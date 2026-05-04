import { loadResourceEntry } from '../dgds/resource.mjs';
import { startProcess, stopProcess } from '../dgds/scripting/process.mjs';
import { StoryScenes } from './metadata/scenes.mjs';

/**
 * Story engine — picks and plays scenes from ACTIVITY.ADS.
 *
 * Rather than relying solely on the hardcoded StoryScenes catalogue, we
 * cross-reference it against the tag IDs that actually exist in the loaded
 * ADS resource, so any scene not present in the binary is silently skipped.
 */
export default class Story {
    constructor(resource, scranticBuffer = null) {
        this.resource = resource;
        this.scranticBuffer = scranticBuffer;
        this.sessionStart = Date.now();
        this.playedScenes = [];
        this.availableScenes = [];
        this._buildSceneList();
    }

    /** Build the list of scenes that are actually present in the resource. */
    _buildSceneList() {
        try {
            const adsEntry = this.resource.getEntry('ACTIVITY.ADS');
            if (!adsEntry) {
                console.warn('ACTIVITY.ADS not found — using full catalogue');
                this.availableScenes = [...StoryScenes];
                return;
            }
            const adsData = loadResourceEntry(adsEntry);
            const existingTagIds = new Set(
                adsData.tags.map(t => t.id)
            );

            this.availableScenes = StoryScenes.filter(s => existingTagIds.has(s.tag));
            console.log(
                `Story: ${this.availableScenes.length} scenes available out of ${StoryScenes.length} catalogued.`,
                this.availableScenes.map(s => `#${s.tag} ${s.description}`)
            );
        } catch (err) {
            console.warn('Failed to probe ACTIVITY.ADS tags, using full catalogue:', err);
            this.availableScenes = [...StoryScenes];
        }
    }

    /**
     * Pick a random scene, weighting:
     *   - Special / infrequent scenes  → 20% chance each when selected
     *   - Regular scenes               → 80% chance
     * Also avoids immediate repeats.
     */
    getRandomScene() {
        if (this.availableScenes.length === 0) return null;

        const regular = this.availableScenes.filter(s => !(s.flags & 0x02));
        const special = this.availableScenes.filter(s => s.flags & 0x02);

        let pool;
        if (special.length > 0 && Math.random() < 0.25) {
            pool = special;
        } else {
            pool = regular.length > 0 ? regular : this.availableScenes;
        }

        // Avoid immediate repeat
        let candidates = pool.filter(s => {
            const lastPlayed = this.playedScenes[this.playedScenes.length - 1];
            return !lastPlayed || s.tag !== lastPlayed.tag;
        });
        if (candidates.length === 0) candidates = pool;

        return candidates[Math.floor(Math.random() * candidates.length)];
    }

    async play() {
        stopProcess(); // clean up any running scene

        const mainContext = document.getElementById('mainCanvas').getContext('2d');
        const context = document.getElementById('canvas').getContext('2d');
        mainContext.clearRect(0, 0, 640, 480);
        context.clearRect(0, 0, 640, 480);

        const scene = this.getRandomScene();
        if (!scene) {
            console.warn('No scenes available to play');
            return;
        }

        this.playedScenes.push(scene);
        if (this.playedScenes.length > 20) this.playedScenes.shift();

        console.log(`Playing scene: #${scene.tag} — ${scene.description}`);

        const entry = this.resource.getEntry(scene.name);
        if (!entry) {
            console.warn(`Scene resource not found: ${scene.name}`);
            // Try next scene after a short pause
            setTimeout(() => this.play(), 2000);
            return;
        }

        const data = loadResourceEntry(entry);

        startProcess({
            type: 'ADS',
            context,
            mainContext,
            data,
            entries: this.resource.entries,
            scranticBuffer: this.scranticBuffer,
            onComplete: () => {
                // Chain to the next scene after a brief pause
                setTimeout(() => this.play(), 1500);
            },
        });
    }
}
