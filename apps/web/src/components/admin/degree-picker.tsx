'use client';
import {
  degreeLevels,
  degreeOptions,
  type ScholarshipInput,
} from '@scholara/shared';
export function DegreePicker({
  value,
  onChange,
}: {
  value: ScholarshipInput['degreeLevels'];
  onChange: (value: ScholarshipInput['degreeLevels']) => void;
}) {
  return (
    <fieldset>
      <legend>Degree levels</legend>
      <p className="muted">
        Choose one or more levels supported by this scholarship.
      </p>
      <div className="row">
        <button
          type="button"
          className="secondary"
          onClick={() => onChange([...degreeLevels])}
        >
          Select all levels
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => onChange([])}
        >
          Clear levels
        </button>
      </div>
      {degreeLevels.map((level) => (
        <label key={level}>
          <span>
            <input
              type="checkbox"
              name="degreeLevels"
              value={level}
              checked={value.includes(level)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...value, level]
                    : value.filter((v) => v !== level),
                )
              }
            />{' '}
            {degreeOptions.find((o) => o.value === level)?.label ?? level}
          </span>
        </label>
      ))}
      {!value.length && (
        <p role="status" className="muted">
          Select at least one degree level before saving.
        </p>
      )}
    </fieldset>
  );
}
