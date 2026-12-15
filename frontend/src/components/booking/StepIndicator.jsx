import { Check } from 'lucide-react';
import './StepIndicator.css';

const STEPS = [
  { number: 1, label: 'Dentist' },
  { number: 2, label: 'Date' },
  { number: 3, label: 'Time Slot' },
  { number: 4, label: 'Details' },
  { number: 5, label: 'Confirm' },
];

export function StepIndicator({ currentStep, maxCompletedStep, onStepClick }) {
  return (
    <nav className="step-rail" aria-label="Booking progress">
      {STEPS.map((step) => {
        const isCompleted = step.number <= maxCompletedStep && step.number < currentStep;
        const isCurrent = step.number === currentStep;
        const canJump = step.number <= maxCompletedStep + 1 && step.number !== currentStep;

        return (
          <button
            key={step.number}
            type="button"
            className={`step-rail__item ${isCurrent ? 'step-rail__item--active' : ''} ${
              isCompleted ? 'step-rail__item--done' : ''
            }`}
            disabled={!canJump}
            onClick={() => canJump && onStepClick(step.number)}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span className="step-rail__num">
              {isCompleted ? <Check size={13} strokeWidth={2.4} /> : `0${step.number}`}
            </span>
            <span className="step-rail__label">{step.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
