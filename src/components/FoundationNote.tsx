import { type ChainGap, getFoundation } from '../lib/filetPattern'

interface FoundationNoteProps {
  squares: number
  chainGap: ChainGap
  // Null when the photo is too unclear to read the first square.
  isFirstSquareFilled: boolean | null
}

/** Tells how many chains to start with. */
export function FoundationNote({ squares, chainGap, isFirstSquareFilled }: FoundationNoteProps) {
  return (
    <div className="rounded-xl bg-soft px-3 py-2">
      {isFirstSquareFilled !== null && (
        <p>{getFoundationText(squares, chainGap, isFirstSquareFilled)}</p>
      )}
      {isFirstSquareFilled === null && (
        <>
          <p>If row 1 starts with a filled square: {getFoundationText(squares, chainGap, true)}</p>
          <p>If it starts with an empty square: {getFoundationText(squares, chainGap, false)}</p>
        </>
      )}
    </div>
  )
}

function getFoundationText(squares: number, chainGap: ChainGap, isFirstSquareFilled: boolean) {
  const { chainCount, firstDcChain } = getFoundation(squares, chainGap, isFirstSquareFilled)
  // An empty first square is finished by that dc, so it must not be worked twice.
  const madeText = isFirstSquareFilled
    ? 'The skipped chains count as the first dc.'
    : 'That finishes the first empty square.'

  // firstDcChain is always 4, 6 or 8, so "th" is always right.
  return (
    <>
      <strong>Chain {chainCount}</strong>, then dc in the {firstDcChain}th chain from the hook. {madeText}
    </>
  )
}
