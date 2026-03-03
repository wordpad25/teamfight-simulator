import React, { useState } from 'react'
import classNames from 'classnames'

import { onDragOver, onDropOnUnit } from '#/ui/helpers/dragDrop'
import { useStore, storeMethods } from '#/store/store'

import type { ChampionUnit } from '#/sim/ChampionUnit'
import type { StarLevel } from '#/sim/helpers/types'

import { getIconURLFor } from '#/ui/helpers/utils'

interface Props {
	unit: ChampionUnit
}

export default function UnitCircle({ unit }: Props) {
	const [showInfo, setShowInfo] = useState(false)

	const simMode = useStore(state => state.simMode)
	const didStart = useStore(state => state.didStart)
	const isBoardEnabled = storeMethods.getters.isBoardEnabled
	const setNumber = useStore(state => state.setNumber) // Used by getIconURLFor

	const currentPosition = unit.coord

	function onStar(starLevel: number) {
		storeMethods.setStarLevel(unit, starLevel as StarLevel)
	}

	function onInfo(event: React.MouseEvent) {
		event.preventDefault()
		setShowInfo(!showInfo)
		return false
	}

	return (
		<div
			className={classNames(
				'hex-unit hex-overlay absolute z-20 pointer-events-auto group',
				unit.team === 0 ? 'team-a' : 'team-b',
				!unit.isInteractable() ? 'opacity-50' : (unit.statusEffects.stealth.active ? 'opacity-75' : '')
			)}
			data-hex={unit.startHex ? `${unit.startHex[0]},${unit.startHex[1]}` : undefined}
			data-bench={unit.benchIndex}
			style={{
				left: `${currentPosition[0] * 100}%`, top: `${currentPosition[1] * 100}%`,
				transform: 'translate(-50%, -50%)',
				transitionProperty: 'margin, opacity',
				transitionDuration: '600ms'
			}}
			draggable={isBoardEnabled}
			onDragStart={(e) => storeMethods.startDragging(e, 'unit', unit.data.apiName!, unit)}
			onDragOver={onDragOver}
			onDrop={(e) => onDropOnUnit(e, unit)}
			onContextMenu={onInfo}
		>
			<div
				className={classNames('circle w-full h-full bg-cover rounded-full text-white font-medium text-center flex justify-center items-center', unit.team === 0 ? 'border-team-a' : 'border-team-b')}
				style={{
					backgroundImage: `url(${getIconURLFor(storeMethods.state, unit.data)})`,
					borderWidth: '0.4vw',
					backgroundPositionX: '90%',
					backgroundSize: '200% 112.5%',
					fontSize: '1.5vw'
				}}
			>
				<div className="icon-name group-hover:block hidden break-words w-full max-h-full leading-tight" style={{textShadow: '0 1px 2px black'}}>
					{unit.data.name}
				</div>
			</div>

			<div
				className={classNames('stars absolute w-full bottom-0 text-center', unit.starLevel === 3 ? 'text-yellow-300' : (unit.starLevel === 2 ? 'text-slate-100' : 'text-amber-800'))}
				style={{ fontSize: '1.7vw' }}
			>
				{[1, 2, 3].map(starLevel => (
					<button
						key={starLevel}
						disabled={unit.isStarLocked || simMode === 'rolldown' || didStart}
						onClick={() => onStar(starLevel)}
					>
						{starLevel <= unit.starLevel ? '★' : '☆'}
					</button>
				))}
			</div>

			{showInfo && (
				<div className="p-1 space-x-1 bg-tertiary inline-flex">
					<div>
						<div>AD:&nbsp;{Math.round(unit.attackDamage())}</div>
						<div>AP:&nbsp;{Math.round(unit.abilityPower())}</div>
						<div>AS:&nbsp;{unit.attackSpeed().toFixed(2)}</div>
						<div>Crit:&nbsp;{Math.round(unit.critChance() * 100)}%</div>
						{unit.dodgeChance() > 0 && <div>Dodge:&nbsp;{Math.round(unit.dodgeChance() * 100)}%</div>}
					</div>
					<div>
						<div>AR:&nbsp;{unit.armor()}</div>
						<div>MR:&nbsp;{unit.magicResist()}</div>
						<div>Range:&nbsp;{unit.range()}</div>
						<div>(+{Math.round(unit.critMultiplier() * 100)}%)</div>
					</div>
				</div>
			)}
		</div>
	)
}