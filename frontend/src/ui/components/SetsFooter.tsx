import React, { useMemo } from 'react'
import classNames from 'classnames'
import { SET_DATA, SET_NUMBERS, type SetNumber } from '@tacticians-academy/academy-library'

import { useStore, setSetNumber, DEFAULT_SET } from '#/store/store'

export default function SetsFooter() {
	const setNumber = useStore(state => state.setNumber)
	const simMode = useStore(state => state.simMode)
	const didStart = useStore(state => state.didStart)
	const loadedSet = useStore(state => state.loadedSet)

	const currentMilestoneID = useMemo(() => SET_DATA[setNumber]?.milestoneID, [setNumber])

	return (
		<footer className="w-fit m-auto relative z-10" style={{ marginTop: '-11vw' }}>
			{(simMode === 'teamfight' || !didStart) && (
				<div className="flex justify-center items-center">
					{SET_NUMBERS.map(set => (
						<button
							key={set}
							className={classNames(
								'w-8 h-8 font-semibold rounded-lg max-lg:w-5 max-lg:h-5 max-lg:text-xs max-lg:rounded-md',
								setNumber === set ? 'bg-quaternary text-inverted' : 'text-tertiary',
								(set !== DEFAULT_SET && !SET_DATA[set]?.milestoneID) ? 'opacity-50' : ''
							)}
							disabled={didStart || !loadedSet}
							onClick={() => setSetNumber(set)}
						>
							{set}
						</button>
					))}
				</div>
			)}
			{simMode === 'teamfight' && (
				<div className="mt-2 text-tertiary flex justify-center space-x-1">
					<a href="https://github.com/tacticians-academy/teamfight-simulator" target="_blank" rel="noreferrer">GitHub</a>
					<span>・</span>
					{currentMilestoneID && (
						<>
							<a href={`https://github.com/tacticians-academy/teamfight-simulator/milestone/${currentMilestoneID}?closed=1`} target="_blank" rel="noreferrer">
								{setNumber} progress
							</a>
							<span>・</span>
						</>
					)}
					<a href={`mailto:tacticians.academy@gmail.com?subject=${encodeURIComponent('Teamfight Simulator Feedback')}`} target="_blank" rel="noreferrer">Send feedback</a>
				</div>
			)}
		</footer>
	)
}