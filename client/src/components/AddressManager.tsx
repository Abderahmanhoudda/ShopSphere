// Saved shipping addresses for the signed-in customer.
// Kept separate from ProfilePage so each file stays focused.

import { useEffect, useState, type FormEvent } from 'react';
import { addressesApi, errorMessage } from '../utils/api';
import type { Address, AddressValues } from '../types';
import { useToast } from '../context/ToastContext';
import { IconHome, IconPlus, IconTrash } from './Icons';

const blank: AddressValues = {
    label: 'Home',
    full_name: '',
    line1: '',
    line2: '',
    city: '',
    postal_code: '',
    country: '',
    phone: '',
};

const asValues = (address: Address): AddressValues => ({
    label: address.label,
    full_name: address.full_name,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    postal_code: address.postal_code,
    country: address.country,
    phone: address.phone,
    is_default: address.is_default === 1,
});

export default function AddressManager() {
    const { toast } = useToast();
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<number | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [values, setValues] = useState<AddressValues>(blank);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const load = () => {
        addressesApi
            .list()
            .then((data) => setAddresses(data.items))
            .catch((e) => setError(errorMessage(e, 'Could not load addresses')))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const openNew = () => {
        setEditing(null);
        setValues(blank);
        setError('');
        setShowForm(true);
    };

    const openEdit = (address: Address) => {
        setEditing(address.id);
        setValues(asValues(address));
        setError('');
        setShowForm(true);
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            if (editing !== null) {
                await addressesApi.update(editing, values);
                toast('Address updated', 'success');
            } else {
                await addressesApi.create(values);
                toast('Address saved', 'success');
            }
            setShowForm(false);
            const data = await addressesApi.list();
            setAddresses(data.items);
        } catch (e) {
            setError(errorMessage(e, 'Could not save address'));
        } finally {
            setBusy(false);
        }
    };

    const remove = async (address: Address) => {
        setBusy(true);
        try {
            await addressesApi.remove(address.id);
            toast('Address removed', 'success');
            const data = await addressesApi.list();
            setAddresses(data.items);
        } catch (e) {
            toast(errorMessage(e, 'Could not remove address'), 'error');
        } finally {
            setBusy(false);
        }
    };

    const makeDefault = async (address: Address) => {
        setBusy(true);
        try {
            await addressesApi.update(address.id, { ...asValues(address), is_default: true });
            const data = await addressesApi.list();
            setAddresses(data.items);
        } catch (e) {
            toast(errorMessage(e, 'Could not update address'), 'error');
        } finally {
            setBusy(false);
        }
    };

    const field = (key: Exclude<keyof AddressValues, 'is_default'>, label: string, id: string) => (
        <div className="field">
            <label className="field__label" htmlFor={id}>
                {label}
            </label>
            <input
                id={id}
                className="input"
                value={values[key] as string}
                onChange={(e) => setValues((current) => ({ ...current, [key]: e.target.value }))}
            />
        </div>
    );

    return (
        <section className="panel address-panel" aria-labelledby="addresses-heading">
            <div className="panel__head">
                <h2 className="panel__title" id="addresses-heading">
                    <IconHome size={16} /> Saved addresses
                </h2>
                <button type="button" className="btn btn--secondary btn--small" onClick={openNew}>
                    <IconPlus size={14} /> Add address
                </button>
            </div>

            {loading ? (
                <p className="muted">Loading addresses…</p>
            ) : addresses.length === 0 && !showForm ? (
                <p className="muted">
                    No saved addresses yet. Add one to make checkout faster next time.
                </p>
            ) : (
                <ul className="address-list">
                    {addresses.map((address) => (
                        <li className="address-card" key={address.id}>
                            <div className="address-card__body">
                                <strong>
                                    {address.label}
                                    {address.is_default === 1 && (
                                        <span className="stock-chip address-card__default">
                                            Default
                                        </span>
                                    )}
                                </strong>
                                <span>{address.full_name}</span>
                                <span>
                                    {address.line1}
                                    {address.line2 ? `, ${address.line2}` : ''}
                                </span>
                                <span>
                                    {address.city}, {address.postal_code}, {address.country}
                                </span>
                                {address.phone && <span>{address.phone}</span>}
                            </div>
                            <div className="address-card__actions">
                                <button
                                    type="button"
                                    className="btn btn--ghost btn--small"
                                    onClick={() => openEdit(address)}
                                >
                                    Edit
                                </button>
                                {address.is_default !== 1 && (
                                    <button
                                        type="button"
                                        className="btn btn--ghost btn--small"
                                        onClick={() => makeDefault(address)}
                                        disabled={busy}
                                    >
                                        Make default
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="icon-button"
                                    aria-label={`Remove ${address.label} address`}
                                    onClick={() => remove(address)}
                                    disabled={busy}
                                >
                                    <IconTrash size={16} />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {showForm && (
                <form className="address-form" onSubmit={submit} noValidate>
                    <h3 className="address-form__title">
                        {editing !== null ? 'Edit address' : 'New address'}
                    </h3>
                    <div className="field-grid">
                        {field('label', 'Label', 'addr-label')}
                        {field('full_name', 'Full name', 'addr-name')}
                        {field('line1', 'Street address', 'addr-line1')}
                        {field('line2', 'Address line 2 (optional)', 'addr-line2')}
                        {field('city', 'City', 'addr-city')}
                        {field('postal_code', 'Postal code', 'addr-postal')}
                        {field('country', 'Country', 'addr-country')}
                        {field('phone', 'Phone (optional)', 'addr-phone')}
                    </div>
                    <label className="checkbox-field">
                        <input
                            type="checkbox"
                            checked={values.is_default === true}
                            onChange={(e) =>
                                setValues((current) => ({ ...current, is_default: e.target.checked }))
                            }
                        />
                        Use as my default address
                    </label>
                    {error && (
                        <p className="field-error" role="alert">
                            {error}
                        </p>
                    )}
                    <div className="address-form__actions">
                        <button type="submit" className="btn btn--primary btn--small" disabled={busy}>
                            {busy ? 'Saving…' : 'Save address'}
                        </button>
                        <button
                            type="button"
                            className="btn btn--ghost btn--small"
                            onClick={() => setShowForm(false)}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}
        </section>
    );
}
