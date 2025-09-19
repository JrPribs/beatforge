# Data Model: UI Artifacts (MPC-Inspired UI)

## UITheme
- id: string (constant "default")
- palette: primary, secondary, surface, background, error
- typography: fontFamily, sizes { xs, sm, md, lg, xl }
- elevation: levels { 0..5 }
- spacing: scale { 0..8 }
- contrastMode: "light" | "dark"

## PadComponent
- id: string (e.g., "pad-1")
- label: string (e.g., "Kick")
- state: "idle" | "pressed" | "recording"
- colorRole: "kick" | "snare" | "hat" | "perc" | "other"
- accessibilityLabel: string
- interaction: { animationMs: number, soundPreview: boolean }

## TransportBar
- bpm: number
- swing: number (0..100)
- metronomeEnabled: boolean
- isPlaying: boolean
- isRecording: boolean

## SectionNavigation
- active: "pads" | "sequencer" | "mixer"
- sections: Array<{ id: string; title: string; order: number }>

## DesignReference
- imagePath: string (from `prompt-images/`)
- notes: string
- mappedElements: string[] (e.g., ["Pad grid", "Transport grouping"])
