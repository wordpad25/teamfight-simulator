import React from 'react'
import classNames from 'classnames'
import type { ShapeEffect } from '#/sim/effects/ShapeEffect'

interface Props {
	effect: ShapeEffect
}

export default function ShapeEffectVue({ effect }: Props) {
	const maxOpacity = effect.opacity ?? 1
	const styles = Object.assign({}, effect.shape.styles(), {
		opacity: effect.activated ? maxOpacity : maxOpacity / 3,
		transitionDuration: `${effect.activated ? 100 : effect.activatesAfterMS}ms`
	})

	return (
		<div
			className={classNames('shape-effect absolute z-10 transition-opacity', effect.source.team === 0 ? 'fill-team-a' : 'fill-team-b')}
			style={styles}
		/>
	)
}