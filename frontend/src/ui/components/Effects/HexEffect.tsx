import React from 'react'
import classNames from 'classnames'
import { getCoordFrom } from '#/sim/helpers/board'
import type { HexEffect } from '#/sim/effects/HexEffect'

interface Props {
	effect: HexEffect
}

export default function HexEffectVue({ effect }: Props) {
	const maxOpacity = effect.opacity ?? 1

	return (
		<div className="hex-effect transition-opacity" style={{ opacity: effect.activated ? maxOpacity : maxOpacity / 3, transitionDuration: `${effect.activated ? 100 : effect.activatesAfterMS}ms` }}>
			{effect.hexes?.map(hex => getCoordFrom(hex)).map(([col, row]) => (
				<div key={`${row},${col}`}>
					<div
						className={classNames('hex hex-overlay absolute z-10', effect.source.team === 0 ? 'team-a' : 'team-b')}
						style={{ left: `${col * 100}%`, top: `${row * 100}%`, transform: 'translate(-50%, -50%)' }}
					/>
				</div>
			))}
		</div>
	)
}