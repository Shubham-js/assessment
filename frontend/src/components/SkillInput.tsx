'use client';

import { useState, KeyboardEvent, useRef } from 'react';

interface Props {
  value: string[];
  onChange: (skills: string[]) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
}

export default function SkillInput({
  value,
  onChange,
  placeholder = 'e.g. react, node.js, python',
  label,
  required,
}: Props) {
  const [inputVal, setInputVal] = useState('');
  const [warning, setWarning] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function addSkill(raw: string) {
    const skill = raw.trim().toLowerCase().replace(/<[^>]*>/g, '').slice(0, 30);
    if (!skill) return;

    if (value.includes(skill)) {
      flash(`"${skill}" is already added`);
      setInputVal('');
      return;
    }
    if (value.length >= 10) {
      flash('Maximum of 10 skills reached');
      return;
    }
    onChange([...value, skill]);
    setInputVal('');
    setWarning('');
  }

  function flash(msg: string) {
    setWarning(msg);
    setTimeout(() => setWarning(''), 1600);
  }

  function removeSkill(skill: string) {
    onChange(value.filter((s) => s !== skill));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(inputVal);
    } else if (e.key === 'Backspace' && !inputVal && value.length > 0) {
      removeSkill(value[value.length - 1]);
    }
  }

  const atLimit = value.length >= 10;

  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      <div
        className="min-h-[44px] w-full border border-gray-300 rounded-lg px-3 py-2 flex flex-wrap gap-1.5 items-center cursor-text focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-shadow"
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((skill) => (
          <span
            key={skill}
            className="animate-skill-in inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 text-xs font-medium px-2.5 py-1 rounded-full border border-indigo-200 select-none"
          >
            {skill}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); removeSkill(skill); }}
              className="text-indigo-400 hover:text-indigo-700 transition-colors leading-none ml-0.5"
              aria-label={`Remove ${skill}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
              </svg>
            </button>
          </span>
        ))}

        {!atLimit && (
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={value.length === 0 ? placeholder : '+ add skill'}
            className="flex-1 min-w-[120px] text-sm outline-none bg-transparent text-gray-700 placeholder:text-gray-400"
          />
        )}
      </div>

      <div className="mt-1 h-4">
        {warning ? (
          <p className="text-xs text-red-500">{warning}</p>
        ) : atLimit ? (
          <p className="text-xs text-amber-600">Maximum of 10 skills reached.</p>
        ) : (
          <p className="text-xs text-gray-400">
            Press <kbd className="font-mono bg-gray-100 px-1 rounded">Enter</kbd> or <kbd className="font-mono bg-gray-100 px-1 rounded">,</kbd> to add · {value.length}/10
          </p>
        )}
      </div>
    </div>
  );
}
