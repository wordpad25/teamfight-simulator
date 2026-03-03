import React from 'react'
import classNames from 'classnames'

import { BonusKey } from '@tacticians-academy/academy-library'

import { useStore, storeMethods } from '#/store/store'

import type { ChampionUnit } from '#/sim/ChampionUnit'
import { StatusEffectType } from '#/sim/helpers/types'

import { onDragOver, onDropOnUnit } from '#/ui/helpers/dragDrop'
import { getIconURLFor } from '#/ui/helpers/utils'

interface Props {
	unit: ChampionUnit
}

const statusEffectSymbols: Record<StatusEffectType, string> = {
	[StatusEffectType.ablaze]: '🔥',
	[StatusEffectType.aoeDamageReduction]: '💦',
	[StatusEffectType.armorReduction]: '🛡',
	[StatusEffectType.attackSpeedSlow]: '❄️',
	[StatusEffectType.banished]: '🕴',
	[StatusEffectType.ccImmune]: '🪨',
	[StatusEffectType.disarm]: '🤺',
	[StatusEffectType.empowered]: '🔋',
	[StatusEffectType.grievousWounds]: '❤️‍🔥',
	[StatusEffectType.invulnerable]: '🕊',
	[StatusEffectType.magicResistReduction]: '🧞',
	[StatusEffectType.stealth]: '👻',
	[StatusEffectType.stunned]: '🔗',
	[StatusEffectType.unstoppable]: '🗝',
}

export default function UnitOverlay({ unit }: Props) {
	const didStart = useStore(state => state.didStart)
	const simMode = useStore(state => state.simMode)

	const currentPosition = unit.coord

	return (
		<div
			className={classNames(
				'hex-unit hex-overlay absolute z-20 group',
				unit.team === 0 ? 'team-a' : 'team-b',
				!unit.isInteractable() ? 'opacity-50' : null
			)}
			style={{
				left: `${currentPosition[0] * 100}%`, top: `${currentPosition[1] * 100}%`,
				transform: 'translate(-50%, -50%)',
				marginTop: '-0.5vw'
			}}
			onDragOver={onDragOver}
			onDrop={(e) => onDropOnUnit(e, unit)}
		>
			<div className="relative w-full border border-gray-800 bg-red-500" style={{ height: '0.9vw', marginBottom: '-1px' }}>
				<div className="h-full bg-green-500" style={{ width: `${100 * unit.health / unit.healthMax}%` }} />
				<div className="absolute inset-0 text-black flex items-center" style={{ fontSize: '0.7vw', lineHeight: '0.7vw' }}>
					<div className="absolute inset-0 flex justify-end">
						{unit.shields.map((shield, index) => shield.activated === true && (
							<div
								key={index}
								style={{ width: shield.type ? '5%' : `${100 * (shield.amount ?? 0) / unit.healthMax}%` }}
								className={classNames('h-full', shield.type === 'spellShield' ? 'bg-purple-600' : (shield.type === 'barrier' ? 'bg-cyan-600' : 'bg-gray-300'))}
							/>
						))}
					</div>
					<span className="ml-px relative z-50">{Math.round(unit.health)}</span>
				</div>
			</div>

			{unit.data.stats.mana > 0 && (
				<div className="relative w-full border border-gray-800 bg-white" style={{ height: '0.7vw', marginBottom: '-1px' }}>
					<div
						className="h-full bg-blue-500"
						style={{ width: `${100 * unit.mana / unit.manaMax()}%`, opacity: unit.getBonuses(BonusKey.ManaReductionPercent) < 0 ? 0.6 : 1 }}
					/>
				</div>
			)}

			<div className="flex">
				{unit.items.map((item, index) => (
					<div
						key={index}
						className={classNames('w-1/3', didStart || simMode === 'rolldown' ? 'pointer-events-none' : 'pointer-events-auto')}
						draggable={!didStart}
						onDragStart={(e) => storeMethods.startDragging(e, 'item', item.name, unit)}
					>
						<img src={getIconURLFor(storeMethods.state, item)} alt={item.name} />
					</div>
				))}
			</div>

			<div className="flex items-center">
				{Object.entries(unit.stacks).map(([key, stack]) => stack && (
					<div key={key} className="w-9 h-5 z-10 pointer-events-auto flex items-center">
						{stack.isBoolean ? (
							<button className={stack.amount ? undefined : 'opacity-50'} onClick={stack.onUpdate}>
								{stack.icon}
							</button>
						) : (
							<span>{stack.icon}</span>
						)}
						{!stack.isBoolean && (
							<input
								value={stack.amount}
								disabled={didStart}
								type="number"
								max={stack.max}
								className="block text-sm font-medium p-0 w-9 h-full bg-transparent border-transparent"
								style={{ textShadow: '0 1px 1px white' }}
								onChange={stack.onUpdate}
							/>
						)}
					</div>
				))}

				{Object.entries(unit.statusEffects).map(([effectType, effect]) => effect.active && (
					<div key={effectType} style={{ textShadow: '0 1px 1px white' }}>
						{statusEffectSymbols[effectType as StatusEffectType]}
					</div>
				))}
			</div>
		</div>
	)
}