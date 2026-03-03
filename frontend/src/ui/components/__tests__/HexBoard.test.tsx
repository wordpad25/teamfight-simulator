import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import HexBoard from '../HexBoard.tsx'
import { useStore, storeMethods } from '#/store/store'

vi.mock('#/store/store', () => ({
  useStore: vi.fn((selector) => {
    const state = {
      setNumber: 6.5,
      simMode: 'teamfight',
      didStart: false,
      socialiteHexes: [null, null],
      units: [],
      benchUnits: [],
      hexEffects: new Set(),
      projectileEffects: new Set(),
      shapeEffects: new Set(),
      targetEffects: new Set(),
      augmentsByTeam: [[], []],
    }
    if (typeof selector === 'function') {
      return selector(state)
    }
    return state
  }),
  state: {
    units: []
  },
  storeMethods: {
    getters: {
      isBoardEnabled: true,
      currentLevelData: [1, 0, 0],
      synergiesByTeam: [[], []],
    },
    dropUnit: vi.fn(),
    deleteUnit: vi.fn(),
    getSocialiteHexStrength: vi.fn(() => 0),
    setSocialiteHex: vi.fn(),
    state: {
      augmentsByTeam: [[], []]
    }
  },
  setData: {
    rowsTotal: 8,
    rowsPerSide: 4,
    champions: [],
    traits: [],
  },
  setDataReactive: {
    compsUser: {}
  }
}))

describe('HexBoard', () => {
  it('renders the save comp button when conditions are met', () => {
    // Condition to render Save Comp button: simMode === 'teamfight' && !didStart
    render(<HexBoard />)

    expect(screen.getByText(/Save/i)).toBeInTheDocument()
    expect(screen.getByText(/Comp/i)).toBeInTheDocument()
  })
})
