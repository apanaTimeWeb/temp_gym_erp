import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SearchableDropdown } from './SearchableDropdown';

const options = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta'].map(label => ({ label, value: label, disabled: label === 'Gamma' }));

describe('shared searchable dropdown', () => {
  it('clears search on outside dismissal and on Escape, restoring trigger focus on Escape', () => {
    render(<SearchableDropdown options={options} onChange={vi.fn()} aria-label="Choose" />);
    const trigger = screen.getByRole('combobox', { name: 'Choose' });
    fireEvent.click(trigger);
    const input = screen.getByRole('textbox');
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: 'Beta' } });
    expect(screen.queryByRole('option', { name: 'Alpha' })).not.toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    fireEvent.click(trigger);
    expect(screen.getByRole('textbox')).toHaveValue('');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Beta' } });
    fireEvent.mouseDown(document.body);
    fireEvent.click(trigger);
    expect(screen.getByRole('textbox')).toHaveValue('');
  });
  it('exposes selectable native buttons and preserves disabled options', () => {
    const onChange = vi.fn();
    render(<SearchableDropdown options={options} onChange={onChange} aria-label="Choose" />);
    const trigger = screen.getByRole('combobox', { name: 'Choose' });
    fireEvent.click(trigger);
    const disabled = screen.getByRole('option', { name: 'Gamma' });
    expect(disabled).toBeDisabled();
    fireEvent.click(disabled);
    expect(onChange).not.toHaveBeenCalled();
    const option = screen.getByRole('option', { name: 'Beta' });
    expect(option.tagName).toBe('BUTTON');
    fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith('Beta');
    expect(trigger).toHaveFocus();
  });
});
