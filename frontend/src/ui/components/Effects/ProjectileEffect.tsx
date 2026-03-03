import React from 'react'
import classNames from 'classnames'
import type { ProjectileEffect } from '#/sim/effects/ProjectileEffect'
import type { HexCoord } from '#/sim/helpers/types'

interface Props {
	effect: ProjectileEffect
}

export default function ProjectileEffectVue({ effect }: Props) {
	const coord = effect.coord.value as unknown as HexCoord

	return (
		<div
			className={classNames('absolute z-40 rounded-full', effect.source.team === 0 ? 'bg-team-a' : 'bg-team-b')}
			style={{
				left: `${coord[0] * 100}%`,
				top: `${coord[1] * 100}%`,
				width: `${effect.width * 100}%`,
				height: `${effect.width * 100}%`,
				opacity: effect.opacity ?? 1,
				transform: 'translate(-50%, -50%)'
			}}
		/>
	)
}