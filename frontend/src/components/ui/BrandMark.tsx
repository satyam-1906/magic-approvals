import logoImg from '../../assets/VerifiedDocumentCheckmarkIcon.png';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src={logoImg}
        alt="Magic Approvals"
        className={compact ? 'h-8 w-8 shrink-0 object-contain' : 'h-9 w-9 shrink-0 object-contain'}
      />
    </div>
  );
}
