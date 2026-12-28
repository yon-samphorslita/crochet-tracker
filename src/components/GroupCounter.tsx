import { useEffect, useRef } from 'react'
import { saveSquareCount } from '../db/projects'
import { useSaveTap } from '../hooks/useSaveTap'
import {
  getCurrentGroupIndex,
  getNextGroupEnd,
  getPreviousGroupEnd,
  type SquareGroup,
} from '../lib/chartReader'
import { type ChainGap, getGroupStitches } from '../lib/filetPattern'
import { Button } from './Button'
import { ErrorNotice } from './ErrorNotice'

interface GroupCounterProps {
  projectId: string
  groups: SquareGroup[]
  squaresDone: number
  chainGap: ChainGap
}

/** Shows the row as groups of filled and empty squares, and tracks the current group. */
export function GroupCounter({ projectId, groups, squaresDone, chainGap }: GroupCounterProps) {
  const { errorMessage, saveTap } = useSaveTap()
  const currentGroupRef = useRef<HTMLLIElement>(null)
  const currentIndex = getCurrentGroupIndex(groups, squaresDone)
  const currentGroup = groups[currentIndex]

  // Long rows scroll inside their box, so keep the current group in view.
  useEffect(() => {
    currentGroupRef.current?.scrollIntoView({ block: 'nearest' })
  }, [currentIndex])

  return (
    <div className="flex flex-col gap-2">
      <ErrorNotice message={errorMessage} />

      <p className="text-sm text-muted">
        This row: {countSquares(groups, true)} filled, {countSquares(groups, false)} empty
      </p>

      <ol className="flex max-h-19 flex-wrap gap-1 overflow-y-auto p-1" aria-label="Groups in this row">
        {groups.map((group, index) => (
          <li
            key={group.endSquare}
            ref={index === currentIndex ? currentGroupRef : undefined}
            aria-current={index === currentIndex ? 'step' : undefined}
            className={`flex h-8 min-w-8 items-center justify-center rounded-md border border-ink px-1 font-semibold tabular-nums ${getGroupClasses(group, index, currentIndex)}`}
          >
            {group.count}
            <span className="sr-only">{group.isFilled ? ' filled' : ' empty'}</span>
          </li>
        ))}
      </ol>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          aria-label="Previous group"
          disabled={squaresDone === 0}
          onClick={() => saveTap(() => saveSquareCount(projectId, (count) => getPreviousGroupEnd(groups, count)))}
          className="w-14"
        >
          −
        </Button>
        <div role="status" className="grow text-center">
          <p className="text-lg font-semibold">
            {currentGroup ? getGroupText(currentGroup) : 'All squares done'}
          </p>
          {currentGroup && <p>{getGroupStitches(currentGroup, chainGap)}</p>}
        </div>
        <Button
          variant="secondary"
          aria-label="Next group"
          disabled={!currentGroup}
          onClick={() => saveTap(() => saveSquareCount(projectId, (count) => getNextGroupEnd(groups, count)))}
          className="w-14"
        >
          +
        </Button>
      </div>
    </div>
  )
}

function getGroupText(group: SquareGroup): string {
  return `${group.count} ${group.isFilled ? 'filled' : 'empty'}`
}

function getGroupClasses(group: SquareGroup, index: number, currentIndex: number): string {
  const colorClasses = group.isFilled ? 'bg-ink text-white' : 'bg-white text-ink'

  if (index === currentIndex) {
    return `${colorClasses} outline-3 outline-marker`
  }

  // An index of -1 means the whole row is done.
  const isDone = currentIndex === -1 || index < currentIndex
  if (isDone) {
    return `${colorClasses} opacity-40`
  }

  return colorClasses
}

function countSquares(groups: SquareGroup[], isFilled: boolean): number {
  const matchingGroups = groups.filter((group) => group.isFilled === isFilled)
  return matchingGroups.reduce((total, group) => total + group.count, 0)
}
