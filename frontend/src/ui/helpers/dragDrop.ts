import { useStore } from '#/store/store'

import type { ChampionUnit } from '#/sim/ChampionUnit'
import type { CustomComp } from '#/sim/data/types'
import type { HexCoord } from '#/sim/helpers/types'
import { getTeamFor } from '#/sim/helpers/hexes'

import { storeMethods } from '#/store/store'

export type DraggableType = 'unit' | 'item' | 'comp' | 'shop'

export function onDragOver(event: any) {
	if (!event.dataTransfer || event.dataTransfer.items.length < 2) return

	event.preventDefault()
}

export function getDragName(event: any) {
	const name = event.dataTransfer?.getData('text/name')
	return name == null || !name.length ? null : name
}
export function getDragType(event: any): DraggableType | undefined {
	return event.dataTransfer?.getData('text/type') as DraggableType
}

export function getDragNameOf(type: DraggableType, event: any) {
	const dragType = getDragType(event)
	if (dragType !== type) {
		return null
	}
	return getDragName(event)
}

export function onDropSell(event: any) {
	const dragUnit = storeMethods.state.dragUnit
	if (!dragUnit) return

	const dragType = getDragType(event)
	if (dragType === 'unit') {
		storeMethods.deleteUnit(dragUnit.startHex ?? dragUnit.benchIndex!)
	} else if (dragType === 'item') {
		const name = getDragName(event)
		if (name != null) {
			storeMethods.deleteItem(name, dragUnit, false)
		}
	}
}

export function onDropOnUnit(event: any, onUnit: ChampionUnit) {
	const type = getDragType(event)
	const name = getDragName(event)
	if (type == null || name == null) return

	event.preventDefault()
	if (type === 'unit') {
		storeMethods.dropUnit(event, name, onUnit.startHex, onUnit.benchIndex)
	} else if (type === 'item') {
		if (storeMethods.state.dragUnit && event.dataTransfer?.effectAllowed === 'copy') {
			storeMethods.copyItem(name, onUnit)
		} else {
			storeMethods.moveItem(name, onUnit, storeMethods.state.dragUnit)
		}
	} else if (type === 'comp') {
		if (onUnit.startHex) {
			onDropComp(name, onUnit.startHex)
		}
	}
}

export function onDropComp(raw: string, hex: HexCoord) {
	const data = JSON.parse(raw) as CustomComp
	const team = getTeamFor(hex)
	storeMethods.setCompForTeam(data, team)
}
