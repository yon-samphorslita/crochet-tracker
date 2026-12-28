import { MAX_NOTES_LENGTH } from '../lib/limits'

interface NotesFieldProps {
  notes: string
  onChange: (notes: string) => void
}

export function NotesField({ notes, onChange }: NotesFieldProps) {
  return (
    <div>
      <label className="flex flex-col gap-2 font-semibold">
        Extra instructions
        <textarea
          value={notes}
          maxLength={MAX_NOTES_LENGTH}
          rows={4}
          onChange={(event) => onChange(event.target.value)}
          className="rounded-xl border border-muted bg-white p-3 text-base font-normal"
        />
      </label>
      <p className="mt-2 text-sm text-muted">
        Optional, such as “Chain 3 and turn after every row”. Shown below the Next button.
      </p>
    </div>
  )
}
