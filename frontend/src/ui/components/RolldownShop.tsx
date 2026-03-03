import React, { useMemo, useEffect, useRef } from 'react'
import classNames from 'classnames'

import UnitCircle from '#/ui/components/UnitCircle.tsx'
import UnitOverlay from '#/ui/components/UnitOverlay.tsx'

import { getAssetPrefixFor } from '@tacticians-academy/academy-library'
import type { ChampionData, TraitData } from '@tacticians-academy/academy-library'

import type { StarLevel } from '#/sim/helpers/types'
import { getWeightedRandom, isEmpty, shuffle } from '#/sim/helpers/utils'

import { setData, useStore, storeMethods, getOwnedCountOf } from '#/store/store'

import { getDragName, getDragType, onDragOver, onDropSell } from '#/ui/helpers/dragDrop'
import { getIconURLFor } from '#/ui/helpers/utils'

const HEADLINER_COST_MAXIMUM_COPIES: Record<number, number | undefined> = {
	1: undefined,
	2: undefined,
	3: undefined,
	4: 4,
	5: 3,
}

let previousShopHash = ''

export default function RolldownShop() {
	const didStart = useStore(state => state.didStart)
	const rolldownActive = useStore(state => state.rolldownActive)
	const setNumber = useStore(state => state.setNumber)
	const gold = useStore(state => state.gold)
	const shop = useStore(state => state.shop)
	const benchUnits = useStore(state => state.benchUnits)

	const { currentLevelData } = storeMethods.getters
	const { dropUnit, canBuy, startDragging, buyUnit } = storeMethods

	const headlinerMaskURL = `url(${getAssetPrefixFor(10, true)}assets/ux/tft/mograph/sets/set10/tft_headliner_badge_mask.tft_set10.png)`

	const shopUIURL = useMemo(() => {
		const prefix = getAssetPrefixFor(setNumber, true) + 'assets/ux/tft/tft_hud_texture_atlas'
		const setVersioned = setNumber >= 11
			? setNumber
			: setNumber >= 10
				? null
				: setNumber === 9.5 || setNumber === 6.5
					? setNumber
					: setNumber >= 8
						? 8
						: null
		const suffix = setVersioned != null ? `.tft_set${setVersioned.toString().replace('.5', '_stage2')}` : ''
		return `url(${prefix}${suffix}.png)`
	}, [setNumber])

	const disableXP = !rolldownActive || gold < 4 || currentLevelData[2] <= 0
	const disableReroll = !rolldownActive || gold < 2

	const refreshShop = useRef(() => {
		storeMethods.state.shopNumber += 1
		storeMethods.state.shopSinceChosen += 1

		const levelIndex = currentLevelData[0] - 1
		const shopCostOdds = (setData.dropRates['Shop'] ?? [])[levelIndex]
		if (!shopCostOdds) {
			return
		}

		let needsChosen = false
		if (setData.headlinerSystemParameters) {
			const chosenShopCount = setData.headlinerSystemParameters['Cadence']
			if (chosenShopCount != null) {
				if (storeMethods.state.chosen != null) {
					needsChosen = storeMethods.state.shopSinceChosen % 4 === 0
				} else {
					needsChosen = true
				}
			}
		}

		const chosenShopIndex = needsChosen ? Math.floor(Math.random() * 5) : -1

		for (let shopIndex = 0; shopIndex < 5; shopIndex += 1) {
			storeMethods.state.shop[shopIndex] = null
		}

		const nextShop = () => {
			for (let shopIndex = 0; shopIndex < 5; shopIndex += 1) {
				const isChosenShop = shopIndex === chosenShopIndex
				if (needsChosen && !isChosenShop) {
					continue
				}

				const starLevel: StarLevel = isChosenShop ? 2 : 1

				const baseCost = getWeightedRandom(shopCostOdds.map((a, shopIndex) => [shopIndex + 1, a]))
				const maxOwnedCopies = HEADLINER_COST_MAXIMUM_COPIES[baseCost]
				const units = storeMethods.state.shopUnitPools[baseCost]
				const countFromPool = Math.pow(3, starLevel - 1)
				const chosenTraits: Record<string, number> = {}
				let unitApiName = ''
				let unit: ChampionData | undefined
				let attemptsLeft = 9

				while (unit == null) {
					attemptsLeft -= 1
					if (attemptsLeft <= 0) {
						break
					}
					unitApiName = getWeightedRandom(Object.entries(units).filter(unit => unit[1] != null), countFromPool)
					const costRepeatLimit = setData.headlinerSystemParameters?.[`${baseCost}CostChampNoRepeatNum`]
					const unitLastShopNumber = storeMethods.state.chosenUnitLastShop[unitApiName]
					if (costRepeatLimit != null && unitLastShopNumber != null && unitLastShopNumber > storeMethods.state.shopNumber - costRepeatLimit) {
						continue
					}
					const checkUnit = setData.champions.find(unitData => unitData.apiName === unitApiName)
					if (checkUnit && isChosenShop) {
						const groupAPIName = setData.combinePoolAPINames[unitApiName] ?? unitApiName
						const totalUnitPoolCount = setData.tierBags[baseCost][groupAPIName]
						const remainingUnitPoolCount = storeMethods.state.shopUnitPools[baseCost][groupAPIName]
						if (remainingUnitPoolCount == null || totalUnitPoolCount == null) {
							continue
						}
						if (maxOwnedCopies != null && getOwnedCountOf(groupAPIName) > maxOwnedCopies) {
							continue
						}

						const possibleTraits = checkUnit.traits
							.map(traitName => setData.traits.find(trait => trait.name === traitName))
							.filter((trait): trait is TraitData => trait != null && trait.effects.length > 1)
						shuffle(possibleTraits)
						for (const possibleTrait of possibleTraits) {
							const traitKey = possibleTrait.apiName
							if (traitKey == null || storeMethods.state.chosenUnitLastTrait[unitApiName] === traitKey || storeMethods.state.chosenPreviousTraits.includes(traitKey)) {
								continue
							}
							const recentTraitNoRepeatNum = setData.headlinerSystemParameters?.['RecentTraitNoRepeatNum']
							if (recentTraitNoRepeatNum != null) {
								storeMethods.state.chosenPreviousTraits.push(traitKey)
								if (storeMethods.state.chosenPreviousTraits.length > recentTraitNoRepeatNum) {
									storeMethods.state.chosenPreviousTraits.shift()
								}
							}
							storeMethods.state.chosenUnitLastShop[unitApiName] = storeMethods.state.shopNumber
							storeMethods.state.chosenUnitLastTrait[unitApiName] = traitKey
							chosenTraits[possibleTrait.name] = 2
							break
						}
					}
					unit = checkUnit
				}
				if (unit) {
					storeMethods.state.shop[shopIndex] = {
						name: unit.name,
						apiName: unitApiName,
						groupAPIName: setData.combinePoolAPINames[unitApiName] ?? unitApiName,
						baseCost,
						countFromPool,
						totalPrice: baseCost * countFromPool,
						icon: unit.icon,
						starLevel,
						traits: unit.traits,
						chosenTraits: !isEmpty(chosenTraits) ? chosenTraits : undefined,
					}
					if (isChosenShop) {
						storeMethods.state.shopSinceChosen = 0
						needsChosen = false
					}
				}
			}
		}

		nextShop()

		const newShopHash = storeMethods.state.shop
			.map(u => (u?.groupAPIName != null ? u.groupAPIName + (u.chosenTraits ? Object.keys(u.chosenTraits).join('') : '') : 'NULL'))
			.sort()
			.join('')
		if (previousShopHash === newShopHash) {
			return refreshShop.current()
		}
		previousShopHash = newShopHash
	})

	function onBuyXP() {
		if (disableXP) return

		storeMethods.state.gold -= 4
		storeMethods.state.xp += 4
	}

	function onReroll() {
		if (disableReroll) return

		storeMethods.state.gold -= 2
		refreshShop.current()
	}

	useEffect(() => {
		function onKey(event: KeyboardEvent) {
			if (event.key === 'd') {
				if (!disableReroll) {
					storeMethods.state.gold -= 2
					refreshShop.current()
				}
			} else if (event.key === 'f') {
				if (!disableXP) {
					storeMethods.state.gold -= 4
					storeMethods.state.xp += 4
				}
			}
		}

		document.addEventListener('keyup', onKey, false)
		return () => {
			document.removeEventListener('keyup', onKey, false)
		}
	}, [disableReroll, disableXP])

	function refreshImageCache() {
		for (const unit of setData.champions) {
			const img = new Image()
			img.src = getIconURLFor(storeMethods.state, unit)
		}
		for (const trait of setData.traits) {
			const img = new Image()
			img.src = getIconURLFor(storeMethods.state, trait)
		}
	}

	function onDrop(event: React.DragEvent, benchIndex: number) {
		const name = getDragName(event as any)
		if (name == null) return
		const type = getDragType(event as any)
		if (type === 'shop') {
			const shopIndex = parseInt(name, 10)
			if (isNaN(shopIndex)) return
			const shopUnit = shop[shopIndex]
			if (!shopUnit) return

			buyUnit(shopUnit, shopIndex)
		} else if (type === 'unit') {
			dropUnit(event as any, name, undefined, benchIndex)
		}
	}

	useEffect(() => {
		if (didStart) {
			refreshImageCache()
			previousShopHash = ''
			refreshShop.current()
		}
	}, [didStart])

	return (
		<div className="absolute left-0 bottom-0 right-0 bg-primary">
			<div className="bench-ui p-1 space-x-1 flex">
				{benchUnits.map((benchUnit, index) => (
					<div
						key={index}
						className="bench-space flex-1 w-0 aspect-square relative border-4 border-secondary flex bg-violet-300/25"
						onDragOver={onDragOver as any}
						onDrop={(e) => onDrop(e, index)}
					>
						{benchUnit && (
							<UnitCircle unit={benchUnit}>
								<UnitOverlay unit={benchUnit} />
							</UnitCircle>
						)}
					</div>
				))}
			</div>
			<div className="flex justify-between">
				<div className="shop-top w-32 mx-1">
					<div className="flex justify-between">
						<div>Lvl. {currentLevelData[0]}</div>
						{currentLevelData[2] > 0 && <div>{currentLevelData[1]}/{currentLevelData[2]}</div>}
					</div>
					<div className={classNames('flex w-full', currentLevelData[2] <= 0 ? 'invisible' : '')}>
						{Array.from({ length: (currentLevelData[2] || 4) / 4 }).map((_, i) => (
							<div key={i} className={classNames('flex-grow m-px h-0.5', (i + 1) * 4 <= currentLevelData[1] ? 'bg-team-a' : 'bg-secondary')} />
						))}
					</div>
				</div>
				<div className="shop-top w-32 mx-1 text-center">{gold}g</div>
				<div className="shop-top w-32 mx-1 text-right">🔓</div>
			</div>
			<div
				className="shop-ui flex"
				style={{ height: '10.59vw', padding: '0.1vw', marginRight: '0.5vw' }}
				onDragOver={onDragOver as any}
				onDrop={onDropSell as any}
			>
				<div className="shop-buttons flex flex-col">
					<button disabled={disableXP} onClick={onBuyXP} className="text-left w-[5vw]">
						<div>Buy XP</div><div>4</div>
					</button>
					<button disabled={disableReroll} onClick={onReroll} className="text-left w-[5vw]">
						<div>Reroll</div><div>2</div>
					</button>
				</div>
				{shop.map((shopItem, index) => (
					<div key={index} className="shop-item flex-1 bg-secondary text-white" style={{ marginLeft: '0.5vw', marginBottom: '0.5vw' }}>
						{shopItem && (
							<button
								disabled={!rolldownActive || !canBuy(shopItem)}
								className={classNames(`cost-${shopItem.baseCost}`, 'shop-item-content relative flex flex-col w-full h-full rounded-sm disabled:opacity-30')}
								draggable={rolldownActive && canBuy(shopItem)}
								onDragStart={(e) => startDragging(e as any, 'shop', index.toString(), null)}
								onClick={() => buyUnit(shopItem, index)}
							>
								<div
									style={{
										backgroundImage: `url(${getIconURLFor(storeMethods.state, shopItem)})`,
										boxSizing: 'border-box',
										marginTop: '0.37vw',
										width: 'calc(100% - 0.7vw)',
										height: '7.15vw'
									}}
									className="shop-unit-area mx-auto bg-cover"
								/>

								<div className="absolute inset-0 z-50">
									<div className="shop-unit-area relative mx-auto" style={{ boxSizing: 'border-box', marginTop: '0.37vw', width: 'calc(100% - 0.7vw)', height: '7.15vw' }}>
										<div className="shop-traits absolute inset-0 h-full text-left flex flex-col justify-end" style={{ paddingBottom: '0.05vw', fontSize: '1.0vw', fontWeight: 300 }}>
											{shopItem.traits.map(trait => (
												<div key={trait} className={classNames('shop-trait flex items-center', shopItem.chosenTraits?.[trait] ? 'chosen' : null)}>
													{shopItem.chosenTraits?.[trait] && (
														<div className="shop-chosen-count absolute bg-black border border-black" style={{ height: '1vw', lineHeight: '1vw', left: '-0.3vw' }}>
															{shopItem.chosenTraits[trait]}
														</div>
													)}
													<img
														src={getIconURLFor(storeMethods.state, setData.traits.find(t => t.name === trait) ?? setData.traits[0])}
														className="border border-black bg-gray-700 p-0.5 pointer-events-none aspect-square"
														style={{ width: '1.2vw', margin: '0 0.25vw', boxShadow: shopItem.chosenTraits?.[trait] ? 'white 0 0 4px 1px' : undefined }}
													/>
													<div>{trait}</div>
												</div>
											))}
										</div>
									</div>
									<div className="shop-name font-serif flex items-center justify-between" style={{ padding: '0 0.7vw', height: '2.3vw', fontSize: '1.2vw' }}>
										<div>{shopItem.name}</div>
										<div>{shopItem.totalPrice}</div>
									</div>
								</div>
								<div
									className="shop-item-frame absolute inset-0 w-full h-full"
									style={{ backgroundImage: shopUIURL, backgroundSize: '124.5vw', backgroundPositionX: shopItem.baseCost % 2 !== 0 ? '-1.02vw' : '-28.12vw', backgroundPositionY: shopItem.baseCost <= 2 ? '-88.43vw' : shopItem.baseCost <= 4 ? '-98.83vw' : '-109.23vw' }}
								>
									{shopItem.starLevel > 1 && (
										<div className={classNames('shop-stars absolute top-0', shopItem.starLevel === 3 ? 'text-yellow-300' : (shopItem.starLevel === 2 ? 'text-slate-100' : 'text-amber-800'))} style={{ marginLeft: '0.2vw', marginTop: '-0.8vw', fontSize: '1.3vw', WebkitTextStroke: '1px #000' }}>
											{Array(shopItem.starLevel).fill('★').join('')}
										</div>
									)}
									{shopItem.chosenTraits && (
										<div className="shop-headliner-overlay relative absolute" style={{ top: '-0.7vw', right: '-1.9vw' }}>
											<img
												src={getAssetPrefixFor(setNumber, true) + 'assets/ux/tft/mograph/sets/set10/tft10_gradient.tft_set10.png'}
												className="shop-headliner-glow w-full h-full absolute inset-0 block w-[6vw]"
												style={{ maskRepeat: 'no-repeat', maskSize: 'contain', maskPosition: 'center', maskImage: headlinerMaskURL, maskMode: 'luminance', maskType: 'luminance' }}
											/>
											<img
												src={getAssetPrefixFor(setNumber, true) + 'assets/ux/tft/mograph/sets/set10/tft_headliner_badge_top.tft_set10.png'}
												className="w-full h-full block w-[6vw]"
											/>
										</div>
									)}
								</div>
							</button>
						)}
					</div>
				))}
			</div>
		</div>
	)
}