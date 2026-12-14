import base64
import hashlib
import json
import os
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, Tuple

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from app.core.config import get_settings

ph = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
)


def hash_password(password: str) -> str:
    return ph.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return ph.verify(password_hash, password)
    except VerifyMismatchError:
        return False
    except Exception:
        return False


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_random_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def create_access_token(user_id: str, email: str) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)).timestamp()),
    }
    return jwt.encode(payload, settings.ACCESS_TOKEN_SECRET, algorithm="HS256")


def create_refresh_token(user_id: str, session_id: str) -> Tuple[str, datetime]:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {
        "sub": user_id,
        "sid": session_id,
        "type": "refresh",
        "jti": secrets.token_hex(12),
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(payload, settings.REFRESH_TOKEN_SECRET, algorithm="HS256")
    return token, expires_at


def decode_access_token(token: str) -> Dict[str, Any]:
    settings = get_settings()
    payload = jwt.decode(token, settings.ACCESS_TOKEN_SECRET, algorithms=["HS256"])
    if payload.get("type") != "access":
        raise jwt.InvalidTokenError("Invalid token type")
    return payload


def decode_refresh_token(token: str) -> Dict[str, Any]:
    settings = get_settings()
    payload = jwt.decode(token, settings.REFRESH_TOKEN_SECRET, algorithms=["HS256"])
    if payload.get("type") != "refresh":
        raise jwt.InvalidTokenError("Invalid token type")
    return payload


# ==============================================================================
# RSA-3072 DIGITAL SIGNATURES (RSA-PSS + SHA-256) & ENVELOPE ENCRYPTION
# ==============================================================================

def _restrict_file_permissions(path: Path) -> None:
    try:
        os.chmod(path, 0o600)
    except Exception:
        pass


def ensure_rsa_keypair(
    private_path_str: str,
    public_path_str: str,
    passphrase: str,
    key_size: int = 3072,
) -> Tuple[rsa.RSAPrivateKey, rsa.RSAPublicKey]:
    priv_path = Path(private_path_str)
    pub_path = Path(public_path_str)
    priv_path.parent.mkdir(parents=True, exist_ok=True)
    pub_path.parent.mkdir(parents=True, exist_ok=True)

    pass_bytes = passphrase.encode("utf-8")

    if priv_path.exists() and pub_path.exists():
        priv_key = serialization.load_pem_private_key(
            priv_path.read_bytes(), password=pass_bytes
        )
        pub_key = serialization.load_pem_public_key(pub_path.read_bytes())
        return priv_key, pub_key  # type: ignore[return-value]

    priv_key = rsa.generate_private_key(public_exponent=65537, key_size=key_size)
    pub_key = priv_key.public_key()

    priv_pem = priv_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.BestAvailableEncryption(pass_bytes),
    )
    pub_pem = pub_key.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    )

    priv_path.write_bytes(priv_pem)
    _restrict_file_permissions(priv_path)
    pub_path.write_bytes(pub_pem)
    return priv_key, pub_key


def get_signing_keys() -> Tuple[rsa.RSAPrivateKey, rsa.RSAPublicKey, str]:
    settings = get_settings()
    priv, pub = ensure_rsa_keypair(
        settings.RSA_SIGNING_PRIVATE_KEY_PATH,
        settings.RSA_SIGNING_PUBLIC_KEY_PATH,
        settings.RSA_KEY_ENCRYPTION_SECRET,
        key_size=3072,
    )
    pub_pem = pub.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    ).decode("utf-8")
    return priv, pub, pub_pem


def get_encryption_keys() -> Tuple[rsa.RSAPrivateKey, rsa.RSAPublicKey]:
    settings = get_settings()
    return ensure_rsa_keypair(
        settings.RSA_ENCRYPTION_PRIVATE_KEY_PATH,
        settings.RSA_ENCRYPTION_PUBLIC_KEY_PATH,
        settings.RSA_KEY_ENCRYPTION_SECRET,
        key_size=3072,
    )


def compute_sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def canonicalize_decision_payload(payload: Dict[str, Any]) -> bytes:
    return json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")


def sign_decision_payload(payload: Dict[str, Any]) -> Tuple[str, str, str]:
    """Returns (signature_b64, payload_sha256_hex, public_key_pem)."""
    priv, _, pub_pem = get_signing_keys()
    canonical = canonicalize_decision_payload(payload)
    payload_hash = compute_sha256_hex(canonical)
    sig_bytes = priv.sign(
        canonical,
        padding.PSS(
            mgf=padding.MGF1(hashes.SHA256()),
            salt_length=padding.PSS.MAX_LENGTH,
        ),
        hashes.SHA256(),
    )
    return base64.b64encode(sig_bytes).decode("ascii"), payload_hash, pub_pem


def verify_decision_signature(
    payload: Dict[str, Any], signature_b64: str, public_key_pem: str
) -> bool:
    try:
        pub_key = serialization.load_pem_public_key(public_key_pem.encode("utf-8"))
        canonical = canonicalize_decision_payload(payload)
        sig_bytes = base64.b64decode(signature_b64.encode("ascii"))
        pub_key.verify(  # type: ignore[union-attr]
            sig_bytes,
            canonical,
            padding.PSS(
                mgf=padding.MGF1(hashes.SHA256()),
                salt_length=padding.PSS.MAX_LENGTH,
            ),
            hashes.SHA256(),
        )
        return True
    except Exception:
        return False


def encrypt_document_envelope(plaintext: bytes) -> Tuple[bytes, str, str]:
    """
    Encrypts document bytes with a fresh AES-256-GCM DEK, then wraps DEK with RSA-OAEP-SHA256.
    Returns (ciphertext_with_nonce, wrapped_dek_b64, plaintext_sha256_hex).
    """
    _, enc_pub = get_encryption_keys()
    plaintext_hash = compute_sha256_hex(plaintext)
    dek = AESGCM.generate_key(bit_length=256)
    nonce = os.urandom(12)
    ciphertext = AESGCM(dek).encrypt(nonce, plaintext, None)
    wrapped_dek = enc_pub.encrypt(
        dek,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None,
        ),
    )
    return nonce + ciphertext, base64.b64encode(wrapped_dek).decode("ascii"), plaintext_hash


def decrypt_document_envelope(ciphertext_with_nonce: bytes, wrapped_dek_b64: str) -> bytes:
    enc_priv, _ = get_encryption_keys()
    wrapped_dek = base64.b64decode(wrapped_dek_b64.encode("ascii"))
    dek = enc_priv.decrypt(
        wrapped_dek,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None,
        ),
    )
    nonce = ciphertext_with_nonce[:12]
    ciphertext = ciphertext_with_nonce[12:]
    return AESGCM(dek).decrypt(nonce, ciphertext, None)
