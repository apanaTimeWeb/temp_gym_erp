'use client';
// RESPONSIBILITY: Owns BMI input state and delegates calculation to the pure PublicLanding BMI utility.
// DATA FLOW: Height/weight input events → local state → submit calculation → result or localized validation key.
import { useCallback, useState, type ChangeEvent, type FormEvent } from 'react';
import { calculatePublicLandingBmi } from '@/app/frontend_public/public_landing/landing_experience/utils/PublicLandingBmiUtils';
import type { PublicLandingBmiResult } from '@/app/frontend_public/public_landing/landing_experience/types/PublicLandingExperienceTypes';

function isPositiveFinite(raw: string): boolean {
  if (raw.trim() === '') return false;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0;
}

/**
 * Provides isolated BMI calculator state and event handlers for the PublicLanding BMI section.
 * @dependencies Pure PublicLanding BMI calculation utility.
 * @edge-cases Non-numeric, zero, or negative inputs clear the previous result, mark only invalid fields, and focus the topmost invalid input (Rule 15B/16, BUG-0320).
 */
export function usePublicLandingBmi() {
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [bmiResult, setBmiResult] = useState<PublicLandingBmiResult | null>(null);
  const [inputErrorKey, setInputErrorKey] = useState<string | null>(null);
  const [heightInvalid, setHeightInvalid] = useState(false);
  const [weightInvalid, setWeightInvalid] = useState(false);

  const handleHeightChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setHeight(event.target.value);
    setBmiResult(null);
    setInputErrorKey(null);
    setHeightInvalid(false);
  }, []);

  const handleWeightChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setWeight(event.target.value);
    setBmiResult(null);
    setInputErrorKey(null);
    setWeightInvalid(false);
  }, []);

  const handleCalculate = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hValid = isPositiveFinite(height);
    const wValid = isPositiveFinite(weight);
    const result = hValid && wValid ? calculatePublicLandingBmi(Number(height), Number(weight)) : null;
    if (!result) {
      setBmiResult(null);
      setInputErrorKey('bmi.positiveValues');
      const hErr = !hValid || (wValid && result === null);
      const wErr = !wValid || (hValid && result === null);
      setHeightInvalid(hErr);
      setWeightInvalid(wErr);
      if (typeof document !== 'undefined') {
        const targetId = hErr ? 'landing-bmi-height' : 'landing-bmi-weight';
        const el = document.getElementById(targetId);
        el?.focus();
        el?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      }
      return;
    }
    setInputErrorKey(null);
    setHeightInvalid(false);
    setWeightInvalid(false);
    setBmiResult(result);
  }, [height, weight]);

  return {
    height,
    weight,
    heightIsPositive: isPositiveFinite(height),
    weightIsPositive: isPositiveFinite(weight),
    heightInvalid,
    weightInvalid,
    bmiResult,
    inputErrorKey,
    handleHeightChange,
    handleWeightChange,
    handleCalculate,
  };
}
