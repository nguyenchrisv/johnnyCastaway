import { loadResources } from './dgds/resource.mjs';
import { drawScreen } from './dgds/graphics.mjs';
import { stopProcess } from './dgds/scripting/process.mjs';
import Story from './scrantic/story.mjs';

/**
 * Bootstrap the engine with pre-loaded ArrayBuffers.
 * Called from index.html once the user has supplied the game files.
 *
 * @param {ArrayBuffer} mapBuffer    Contents of RESOURCE.MAP
 * @param {ArrayBuffer} resBuffer    Contents of RESOURCE.001
 * @param {ArrayBuffer|null} scrBuffer  Contents of SCRANTIC.SCR (optional, for audio)
 */
export const run = async (mapBuffer, resBuffer, scrBuffer = null) => {
    const mainContext = document.getElementById('mainCanvas').getContext('2d');
    mainContext.clearRect(0, 0, 640, 480);

    // Load and index all resources
    const res = loadResources(mapBuffer, resBuffer);
    const resource = res.getResource('RESOURCE.001');

    if (!resource) {
        throw new Error('Could not find RESOURCE.001 in the index file. ' +
            'Make sure you loaded the correct files.');
    }

    // Load the VGA palette first so all subsequent sprite decoding uses it
    const palEntry = resource.getEntry('JOHNCAST.PAL') || resource.getEntry('ACTIVITY.PAL');
    if (palEntry) {
        resource.loadEntry(palEntry.name);
    }

    // Show the intro screen for a moment
    const introEntry = resource.getEntry('INTRO.SCR');
    if (introEntry) {
        const introRes = resource.loadEntry('INTRO.SCR');
        drawScreen(introRes, mainContext);
        await new Promise(r => setTimeout(r, 2500));
    }

    mainContext.clearRect(0, 0, 640, 480);

    // Start the story loop
    const story = new Story(resource, scrBuffer);
    story.play();
};

// Exposed so the UI can cleanly stop the animation before going back to
// the loader (or restarting). Called from resetToLoader() in index.html.
export { stopProcess };
