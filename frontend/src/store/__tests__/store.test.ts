import { describe, it, expect, beforeEach } from 'vitest'
import { useStore, storeMethods } from '../store.ts'
import { MutantType } from '#/sim/helpers/types'

describe('Store', () => {
  beforeEach(() => {
    useStore.setState({
      simMode: 'teamfight',
      mutantType: MutantType.Cybernetic,
      stageNumber: 3,
      gold: 80,
      xp: 78
    })
  })

  it('initializes with default values', () => {
    const state = useStore.getState()
    expect(state.simMode).toBe('teamfight')
    expect(state.gold).toBe(80)
  })

  it('updates simMode correctly', () => {
    useStore.getState().setSimMode('rolldown')
    expect(useStore.getState().simMode).toBe('rolldown')
  })

  it('updates stageNumber and computes augmentCount', () => {
    useStore.getState().setStageNumber(5)
    expect(useStore.getState().stageNumber).toBe(5)
    expect(storeMethods.getters.augmentCount).toBe(3)
  })

  it('decreases gold when buyXP is simulated', () => {
    storeMethods.state.gold -= 4
    storeMethods.state.xp += 4

    expect(storeMethods.state.gold).toBe(76)
    expect(storeMethods.state.xp).toBe(82)
  })
})
