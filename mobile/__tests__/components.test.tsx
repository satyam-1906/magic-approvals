import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { ApprovalStepper } from '../src/components/ApprovalStepper';
import { ErrorState, LoadingState } from '../src/components/ScreenState';
import { StatusBadge } from '../src/components/StatusBadge';
import type { WorkflowStep } from '../src/types/models';

describe('Mobile UI components', () => {
  it('renders StatusBadge labels correctly', () => {
    const { getByText } = render(<StatusBadge status="changes_requested" />);
    expect(getByText('Changes Requested')).toBeTruthy();
  });

  it('renders ApprovalStepper progress and reviewer stages', () => {
    const steps: WorkflowStep[] = [
      {
        id: 's1',
        step_order: 1,
        parallel_group: 1,
        is_parallel: false,
        reviewer_name: 'Club President',
        reviewer_role: 'President',
        department: 'CSE',
        status: 'approved',
        decided_at: '2026-01-10T10:00:00Z',
        comment: 'Looks good',
      },
      {
        id: 's2',
        step_order: 2,
        parallel_group: 2,
        is_parallel: false,
        reviewer_name: 'Dr. Meera',
        reviewer_role: 'Faculty Coordinator',
        department: 'CSE',
        status: 'current',
      },
    ];

    const { getByText } = render(<ApprovalStepper steps={steps} />);
    expect(getByText('1 of 2 completed')).toBeTruthy();
    expect(getByText(/Club President/)).toBeTruthy();
    expect(getByText(/Dr\. Meera/)).toBeTruthy();
    expect(getByText('Faculty Coordinator')).toBeTruthy();
    expect(getByText('Looks good')).toBeTruthy();
  });

  it('renders LoadingState and ErrorState with retry button', () => {
    const loading = render(<LoadingState label="Fetching approvals..." />);
    expect(loading.getByText('Fetching approvals...')).toBeTruthy();

    const onRetry = jest.fn();
    const err = render(<ErrorState message="Network timeout" onRetry={onRetry} />);
    expect(err.getByText('Network timeout')).toBeTruthy();
    fireEvent.press(err.getByText('Try Again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
