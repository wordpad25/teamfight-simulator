import React, { useMemo, useState, useEffect } from 'react'
import classNames from 'classnames'

import HexEffectVue from '#/ui/components/Effects/HexEffect.tsx'
import ProjectileEffectVue from '#/ui/components/Effects/ProjectileEffect.tsx'
import ShapeEffectVue from '#/ui/components/Effects/ShapeEffect.tsx'
import TargetEffectVue from '#/ui/components/Effects/TargetEffect.tsx'
import UnitCircle from '#/ui/components/UnitCircle.tsx'
import UnitOverlay from '#/ui/components/UnitOverlay.tsx'

import { TraitKey } from '@tacticians-academy/academy-library'

import { useStore, storeMethods, setData, setDataReactive, moveUnit } from '#/store/store'
import { saveComps, saveUnits, toStorage } from '#/store/storage'

import { boardRowsCols, calculateCoordForHex, getClosestHexAvailableTo, getCoordFrom, getDefaultHexFor } from '#/sim/helpers/board'
import { getInverseHex, getMirrorHex, getTeamForRow, isSameHex } from '#/sim/helpers/hexes'
import type { HexCoord } from '#/sim/helpers/types'
import { BOARD_COL_COUNT, UNIT_SIZE_PROPORTION } from '#/sim/helpers/constants'
import { getUnitsOfTeam } from '#/sim/helpers/effectUtils'

import { BOARD_UNITS_RAW, HEX_SIZE_UNITS } from '#/ui/helpers/constants'
import { getDragName, getDragType, onDragOver, onDropComp } from '#/ui/helpers/dragDrop'

const HEX_VW = `${HEX_SIZE_UNITS}vw`
const unitSize = `${100 * UNIT_SIZE_PROPORTION}%`

export default function HexBoard() {
	const setNumber = useStore(state => state.setNumber)
	const simMode = useStore(state => state.simMode)
	const didStart = useStore(state => state.didStart)
	const socialiteHexes = useStore(state => state.socialiteHexes)
	const units = useStore(state => state.units)
	const benchUnits = useStore(state => state.benchUnits)
	const hexEffects = useStore(state => Array.from(state.hexEffects))
	const projectileEffects = useStore(state => Array.from(state.projectileEffects))
	const shapeEffects = useStore(state => Array.from(state.shapeEffects))
	const targetEffects = useStore(state => Array.from(state.targetEffects))

	const { currentLevelData, isBoardEnabled, synergiesByTeam } = storeMethods.getters
	const { dropUnit, deleteUnit, getSocialiteHexStrength, setSocialiteHex } = storeMethods

	const showingSocialite = isBoardEnabled && Math.floor(setNumber) === 6

	const socialitesByTeam = useMemo(() => {
		return synergiesByTeam.map(teamSynergies => teamSynergies.some(synergyData => synergyData.key === TraitKey.Socialite))
	}, [synergiesByTeam])

	const [hexForMenu, setHexForMenu] = useState<HexCoord | null>(null)
	const coordForMenu = hexForMenu ? getCoordFrom(hexForMenu) : null
	const sourceHexForMenu = hexForMenu ? getMirrorHex(hexForMenu) : null

	function onDrop(event: React.DragEvent, hex: HexCoord) {
		const type = getDragType(event)
		const name = getDragName(event)
		if (name == null) return

		event.preventDefault()
		if (type === 'unit') {
			dropUnit(event, name, hex, undefined)
		} else if (type === 'comp') {
			onDropComp(name, hex)
		}
	}

	function onHexMenu(e: React.MouseEvent, hex: HexCoord) {
		e.preventDefault()
		setHexForMenu(showingSocialite ? hex : null)
	}

	function setSocialite(socialiteIndex: number) {
		if (!sourceHexForMenu) return
		setSocialiteHex(socialiteIndex, isSameHex(socialiteHexes[socialiteIndex], sourceHexForMenu) ? null : sourceHexForMenu)
	}

	function onClearHexMenu(event?: React.MouseEvent) {
		event?.preventDefault()
		setHexForMenu(null)
	}

	const saveCompCoord = useMemo(() => calculateCoordForHex(BOARD_COL_COUNT - 1, setData.rowsTotal), [])

	function onSaveComp() {
		const name = window.prompt('Enter a name for this comp:')?.trim()
		if (name != null && name.length) {
			const activeUnits = toStorage(getUnitsOfTeam(0))
			setDataReactive.compsUser[name] = {
				augments: storeMethods.state.augmentsByTeam[1].map(augmentData => augmentData?.name ?? null),
				units: activeUnits,
			}
			saveComps(setNumber)
		}
	}

	const canSaveComp = getUnitsOfTeam(0).length > 1

	function getUnitUnderMouse() {
		let n: HTMLElement | null = document.querySelector(":hover")
		while (n) {
			if (n.dataset.bench != null) {
				return parseInt(n.dataset.bench, 10)
			}
			if (n.dataset.hex != null) {
				return n.dataset.hex.split(',').map(n => parseInt(n, 10)) as HexCoord
			}
			n = n.querySelector(":hover")
		}
		return undefined
	}

	useEffect(() => {
		function onKey(event: KeyboardEvent) {
			if (!storeMethods.getters.isBoardEnabled) return

			if (event.key === 'e') {
				const unitLocation = getUnitUnderMouse()
				if (unitLocation != null) {
					deleteUnit(unitLocation)
				}
			} else if (event.key === 'w') {
				const unitLocation = getUnitUnderMouse()
				if (unitLocation != null) {
					if (typeof unitLocation === 'number') {
						if (getUnitsOfTeam(0).length >= currentLevelData[0]) {
							return
						}
						const hex = getClosestHexAvailableTo(getDefaultHexFor(0), units) //TODO use exact hexes from game
						const unit = benchUnits[unitLocation]
						if (hex && unit) {
							moveUnit(unit, hex, undefined)
						}
					} else {
						const unit = units.find(u => u.isAt(unitLocation))
						if (!unit) return

						if (simMode === 'rolldown') {
							const benchIndex = benchUnits.findIndex(benchUnit => benchUnit == null)
							if (benchIndex !== -1) {
								moveUnit(unit, undefined, benchIndex)
							}
						} else {
							const inverseHex = getInverseHex(unitLocation)
							const inverseUnit = units.find(u => u.isAt(inverseHex))
							moveUnit(unit, inverseHex, undefined)
							if (inverseUnit) {
								moveUnit(inverseUnit, unitLocation, undefined)
							}
							saveUnits(setNumber)
						}
					}
				}
			}
		}

		document.addEventListener('keyup', onKey, false)
		return () => {
			document.removeEventListener('keyup', onKey, false)
		}
	}, [isBoardEnabled, simMode, currentLevelData, units, benchUnits, deleteUnit, setNumber])

	return (
		<div className={classNames('board transition-all duration-600', simMode)} style={{ marginTop: simMode === 'rolldown' ? `-${BOARD_UNITS_RAW * (setData.rowsPerSide / 10)}vw` : undefined }}>
			<div className="relative">
				<div className="overflow-x-hidden aspect-square">
					{simMode === 'rolldown' && (
						<div className="available-slots absolute inset-0 text-tertiary flex justify-center items-center text-[12vw]">
							{getUnitsOfTeam(0).length} / {currentLevelData[0]}
						</div>
					)}
					{boardRowsCols.map((row, rowIndex) => rowIndex < setData.rowsTotal && row.map((colRow) => {
						const team = getTeamForRow(rowIndex)
						return (
							<div
								key={`${colRow.hex[0]},${colRow.hex[1]}`}
								className={classNames('hex absolute transition-all duration-600', team === 0 ? 'team-a bg-violet-300/25' : 'team-b bg-rose-300/25', simMode === 'rolldown' && team === 1 ? 'opacity-0' : '')}
								style={{
									width: HEX_VW, height: HEX_VW,
									clipPath: 'polygon(0% 25%, 0% 75%, 50% 100%, 100% 75%, 100% 25%, 50% 0%)',
									left: `${colRow.coord[0] * 100}%`, top: `${colRow.coord[1] * 100}%`,
									transform: 'translate(-50%, -50%)',
									boxShadow: showingSocialite && socialitesByTeam[team] && getSocialiteHexStrength(colRow.hex) > 0 ? `inset 0 0 ${3 - getSocialiteHexStrength(colRow.hex)}vw blue` : undefined
								}}
								draggable={simMode === 'teamfight'}
								onDragOver={onDragOver}
								onDrop={(e) => onDrop(e, colRow.hex)}
								onContextMenu={(e) => onHexMenu(e, colRow.hex)}
								data-hex={`${colRow.hex[0]},${colRow.hex[1]}`}
							/>
						)
					}))}
					{simMode === 'teamfight' && !didStart && (
						<button
							disabled={!canSaveComp}
							className="hex absolute team-a disabled:opacity-25"
							style={{
								width: HEX_VW, height: HEX_VW,
								clipPath: 'polygon(0% 25%, 0% 75%, 50% 100%, 100% 75%, 100% 25%, 50% 0%)',
								left: `${saveCompCoord[0] * 100}%`, top: `${saveCompCoord[1] * 100}%`,
								transform: 'translate(-50%, -50%)'
							}}
							onClick={onSaveComp}
						>
							<div className="absolute inset-0 w-[94%] h-[94%] m-auto bg-primary text-secondary flex justify-center items-center text-[1.7vw]" style={{clipPath: 'polygon(0% 25%, 0% 75%, 50% 100%, 100% 75%, 100% 25%, 50% 0%)'}}>
								<div className="absolute inset-0 z-50 flex items-center justify-center">
									Save<br/>Comp
								</div>
							</div>
						</button>
					)}
				</div>
				<div className="absolute inset-0 pointer-events-none">
					{units.map(unit => unit.hasCollision() && <UnitCircle key={unit.instanceID} unit={unit} />)}
					{units.map(unit => unit.hasCollision() && <UnitOverlay key={`overlay-${unit.instanceID}`} unit={unit} />)}

					{hexEffects.map(effect => effect.started.value && <HexEffectVue key={effect.instanceID} effect={effect} />)}
					{projectileEffects.map(effect => effect.started.value && <ProjectileEffectVue key={effect.instanceID} effect={effect} />)}
					{shapeEffects.map(effect => effect.started.value && <ShapeEffectVue key={effect.instanceID} effect={effect} />)}
					{targetEffects.map(effect => {
						if (!effect.started.value) return null
						return Array.from(effect.sourceTargets.value).map((sourceTarget, index) => (
							<TargetEffectVue key={`${effect.instanceID}-${index}`} effect={effect} sourceTarget={sourceTarget} />
						))
					})}

					{coordForMenu && showingSocialite && (
						<div
							className="absolute pointer-events-auto bg-tertiary text-primary flex flex-col justify-center space-y-1"
							style={{
								left: `${coordForMenu[0] * 100}%`, top: `${coordForMenu[1] * 100}%`,
								width: HEX_VW, height: HEX_VW,
								clipPath: 'polygon(0% 25%, 0% 75%, 50% 100%, 100% 75%, 100% 25%, 50% 0%)',
								transform: 'translate(-50%, -50%)'
							}}
							onClick={onClearHexMenu}
							onContextMenu={onClearHexMenu}
						>
							<button className="mx-1 rounded-full bg-quaternary text-[1.3vw]" onClick={() => setSocialite(0)}>
								{isSameHex(socialiteHexes[0], sourceHexForMenu) ? '❎' : ''} Socialite
							</button>
							<button className="mx-1 rounded-full bg-quaternary text-[1.3vw]" onClick={() => setSocialite(1)}>
								{isSameHex(socialiteHexes[1], sourceHexForMenu) ? '❎' : ''} Duet
							</button>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}