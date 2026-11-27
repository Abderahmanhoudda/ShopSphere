// ShopSphere - quantity stepper (accessible, keyboard friendly)

import { IconMinus, IconPlus } from './Icons';

interface Props {
    value: number;
    min?: number;
    max: number;
    onChange: (value: number) => void;
    disabled?: boolean;
    label?: string;
}

export default function QuantityStepper({
    value,
    min = 1,
    max,
    onChange,
    disabled = false,
    label = 'Quantity',
}: Props) {
    const clamp = (next: number) => Math.min(Math.max(next, min), Math.max(max, min));

    return (
        <div className={`stepper${disabled ? ' stepper--disabled' : ''}`} role="group" aria-label={label}>
            <button
                type="button"
                className="stepper__button"
                aria-label="Decrease quantity"
                disabled={disabled || value <= min}
                onClick={() => onChange(clamp(value - 1))}
            >
                <IconMinus size={15} />
            </button>
            <span className="stepper__value" aria-live="polite">
                {value}
            </span>
            <button
                type="button"
                className="stepper__button"
                aria-label="Increase quantity"
                disabled={disabled || value >= max}
                onClick={() => onChange(clamp(value + 1))}
            >
                <IconPlus size={15} />
            </button>
        </div>
    );
}
