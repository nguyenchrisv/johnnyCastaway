import { FlagType, PointType, HeadingType } from './types.mjs';

/**
 * Full scene catalogue for ACTIVITY.ADS.
 *
 * Each entry maps a tag ID in the ADS file to descriptive metadata used
 * by the walking-sequence engine (start/end position, flags).
 *
 * Tag IDs 1–40 cover all known scenes from the original game.
 * Any tag that doesn't exist in the resource file will be silently skipped
 * at runtime when story.mjs builds the playable scene list.
 */

const defaultScene = {
    name: 'ACTIVITY.ADS',
    scene: '',
    storyDay: 0,
    tag: 0,
    description: '',
    startPoint: PointType.A,
    startHeading: HeadingType.S,
    endPoint: PointType.A,
    endHeading: HeadingType.S,
    flags: FlagType.NONE
};

export const StoryScenes = [
    // ── Regular activities ──────────────────────────────────────────────────
    {
        ...defaultScene,
        tag: 1,
        description: 'GAG DIVES',
        startPoint: PointType.E,
        startHeading: HeadingType.SE,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 2,
        description: 'FISHING',
        startPoint: PointType.C,
        startHeading: HeadingType.S,
        endPoint: PointType.C,
        endHeading: HeadingType.S,
        flags: FlagType.NONE
    },
    {
        ...defaultScene,
        tag: 3,
        description: 'JOGGING',
        startPoint: PointType.A,
        startHeading: HeadingType.E,
        endPoint: PointType.F,
        endHeading: HeadingType.W,
        flags: FlagType.NONE
    },
    {
        ...defaultScene,
        tag: 4,
        description: 'MUNDANE DIVE',
        startPoint: PointType.E,
        startHeading: HeadingType.SE,
        endPoint: PointType.E,
        endHeading: HeadingType.SE,
        flags: FlagType.LOW_TIDE
    },
    {
        ...defaultScene,
        tag: 5,
        description: 'NATIVE 1',
        startPoint: PointType.E,
        startHeading: HeadingType.SW,
        flags: FlagType.SPECIAL_SCENE | FlagType.LOW_TIDE
    },
    {
        ...defaultScene,
        tag: 6,
        description: 'GAG JOHN READ',
        startPoint: PointType.D,
        startHeading: HeadingType.SW,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 7,
        description: 'MUNDANE JOHN READ',
        startPoint: PointType.D,
        startHeading: HeadingType.SW,
        endPoint: PointType.F,
        endHeading: HeadingType.SW,
        flags: FlagType.LOW_TIDE
    },
    {
        ...defaultScene,
        tag: 8,
        description: 'JOHN BATH',
        endPoint: PointType.D,
        endHeading: HeadingType.SE,
        flags: FlagType.NO_SEQUENCE
    },
    {
        ...defaultScene,
        tag: 9,
        description: 'NATIVE 3',
        startPoint: PointType.E,
        startHeading: HeadingType.E,
        flags: FlagType.SPECIAL_SCENE | FlagType.LOW_TIDE
    },
    {
        ...defaultScene,
        tag: 10,
        description: 'GULL 1 READING',
        startPoint: PointType.D,
        startHeading: HeadingType.SW,
        flags: FlagType.SPECIAL_SCENE | FlagType.LOW_TIDE
    },
    {
        ...defaultScene,
        tag: 11,
        description: 'GULL 2 BATHING',
        flags: FlagType.SPECIAL_SCENE | FlagType.NO_SEQUENCE
    },
    {
        ...defaultScene,
        tag: 12,
        description: 'GULL 3 STILL READING',
        startPoint: PointType.D,
        startHeading: HeadingType.SW,
        flags: FlagType.SPECIAL_SCENE | FlagType.LOW_TIDE
    },
    // ── Special / infrequent events ─────────────────────────────────────────
    {
        ...defaultScene,
        tag: 13,
        description: 'MERMAID VISIT',
        startPoint: PointType.C,
        startHeading: HeadingType.S,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 14,
        description: 'LILLIPUTIAN PIRATES',
        startPoint: PointType.B,
        startHeading: HeadingType.S,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 15,
        description: 'RESCUE BOAT PASSES',
        startPoint: PointType.A,
        startHeading: HeadingType.E,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 16,
        description: 'RESCUE HELICOPTER',
        startPoint: PointType.B,
        startHeading: HeadingType.N,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 17,
        description: 'SANDCASTLE BUILD',
        startPoint: PointType.B,
        startHeading: HeadingType.S,
        endPoint: PointType.B,
        endHeading: HeadingType.S,
        flags: FlagType.NONE
    },
    {
        ...defaultScene,
        tag: 18,
        description: 'BOTTLE MESSAGE',
        startPoint: PointType.C,
        startHeading: HeadingType.SW,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 19,
        description: 'SHARK APPEARS',
        startPoint: PointType.E,
        startHeading: HeadingType.S,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 20,
        description: 'TREASURE CHEST',
        startPoint: PointType.B,
        startHeading: HeadingType.E,
        flags: FlagType.SPECIAL_SCENE | FlagType.LOW_TIDE
    },
    // ── Holiday scenes ──────────────────────────────────────────────────────
    {
        ...defaultScene,
        tag: 21,
        description: 'NEW YEAR\'S EVE',
        flags: FlagType.SPECIAL_SCENE | FlagType.NO_SEQUENCE
    },
    {
        ...defaultScene,
        tag: 22,
        description: 'ST PATRICK\'S DAY',
        flags: FlagType.SPECIAL_SCENE | FlagType.NO_SEQUENCE
    },
    {
        ...defaultScene,
        tag: 23,
        description: 'HALLOWEEN',
        flags: FlagType.SPECIAL_SCENE | FlagType.NO_SEQUENCE
    },
    {
        ...defaultScene,
        tag: 24,
        description: 'CHRISTMAS',
        flags: FlagType.SPECIAL_SCENE | FlagType.NO_SEQUENCE
    },
    // ── Story-arc scenes (rare) ─────────────────────────────────────────────
    {
        ...defaultScene,
        tag: 25,
        description: 'RAFT BUILDING',
        startPoint: PointType.B,
        startHeading: HeadingType.S,
        flags: FlagType.STORY_SCENE
    },
    {
        ...defaultScene,
        tag: 26,
        description: 'RAFT LAUNCH',
        startPoint: PointType.B,
        startHeading: HeadingType.S,
        flags: FlagType.STORY_SCENE
    },
    {
        ...defaultScene,
        tag: 27,
        description: 'THE END / PARACHUTE RETURN',
        flags: FlagType.STORY_SCENE | FlagType.NO_SEQUENCE
    },
    // ── Extra misc scenes (tags 28–40 present in various releases) ───────────
    {
        ...defaultScene,
        tag: 28,
        description: 'JOHN SLEEPS',
        startPoint: PointType.A,
        startHeading: HeadingType.S,
        endPoint: PointType.A,
        endHeading: HeadingType.S,
        flags: FlagType.NONE
    },
    {
        ...defaultScene,
        tag: 29,
        description: 'JOHN STRETCHES',
        startPoint: PointType.A,
        startHeading: HeadingType.S,
        flags: FlagType.NONE
    },
    {
        ...defaultScene,
        tag: 30,
        description: 'BIRD LANDS',
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 31,
        description: 'NATIVE 2',
        startPoint: PointType.E,
        startHeading: HeadingType.SW,
        flags: FlagType.SPECIAL_SCENE | FlagType.LOW_TIDE
    },
    {
        ...defaultScene,
        tag: 32,
        description: 'BOTTLE ARRIVES',
        startPoint: PointType.C,
        startHeading: HeadingType.SW,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 33,
        description: 'JOHN EXERCISES',
        flags: FlagType.NONE
    },
    {
        ...defaultScene,
        tag: 34,
        description: 'RAIN CLOUD',
        flags: FlagType.SPECIAL_SCENE | FlagType.NO_SEQUENCE
    },
    {
        ...defaultScene,
        tag: 35,
        description: 'JOHN DAYDREAMS',
        startPoint: PointType.D,
        startHeading: HeadingType.SW,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 36,
        description: 'VENUS VISIT',
        flags: FlagType.SPECIAL_SCENE | FlagType.NO_SEQUENCE
    },
    {
        ...defaultScene,
        tag: 37,
        description: 'SHIP ON HORIZON',
        startPoint: PointType.A,
        startHeading: HeadingType.E,
        flags: FlagType.SPECIAL_SCENE
    },
    {
        ...defaultScene,
        tag: 38,
        description: 'ALIEN VISIT',
        flags: FlagType.SPECIAL_SCENE | FlagType.NO_SEQUENCE
    },
    {
        ...defaultScene,
        tag: 39,
        description: 'JOHN WRITES SOS',
        startPoint: PointType.B,
        startHeading: HeadingType.S,
        flags: FlagType.NONE
    },
    {
        ...defaultScene,
        tag: 40,
        description: 'PALM TREE COCONUT',
        startPoint: PointType.E,
        startHeading: HeadingType.N,
        flags: FlagType.SPECIAL_SCENE
    },
];
