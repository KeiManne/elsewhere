# Did you leave Yui any tea?

Yui used to forget you the moment you took the springboard. Now she wants to know if you left her any tea.

## Through the roof

Take the board from Yui at the first bridge. Once you’re across the river, turn right at the letterbox and put the board on the jade tile. Jump forwards through the roof of the tea house. Pour a cup, leave through the open side and walk back to the bridge.

Try drinking the tea on your second visit. Yui has a different answer. You can leave her question open, say no or walk away without losing the exchange. If you return the bell to the fox, listen for the chime in the gap as she turns.

## What to look for

In the first phone recording the edge of the screen cut off the board. The next take put the reply buttons over Yui’s eyes on a small phone. Check that you can see both white arrows and read both choices as you turn the phone sideways. Tilt the view or take a step to regain control of the camera.

I made the seven takes locally with Qwen3 VoiceDesign. The test clock can race ahead of the audio. The silent run now uses the mouth movements from the recording. In the live run, watch Moss spread the planks as he says “four”. Leave his question open and count them. You still have to dig up the log to keep any wood.

## Interrupt a reply

Ask Yui about tea. Answer her, then open the map while she’s speaking. When you come back, she should ask again. Let her finish and she’ll remember your answer. Switch to third person and back during a question. Decline and check that the aiming mark returns.

At 568 × 320, the first layout left less than a pixel between “Not now” and Crouch. The arrow now disappears on short, narrow screens. The test checks for at least eight pixels between a reply and the movement controls. Break and Place disappear while you choose. You can use them as soon as Moss tells you to grab the log.

## Repeat the walk

Run these in the game repository. The last command needs FFmpeg.

```sh
npm run build
node production/vale.cjs /tmp/tea/keeper --keeper
node production/vale.cjs /tmp/tea/steady --keeper --steady
node production/vale.cjs /tmp/tea/moss --joiner
node production/vale.cjs /tmp/tea/walk
node production/sirocco-reel.cjs /tmp/tea/live tea-desk tea-touch keeper-desk keeper-touch joiner-desk joiner-touch
```

The tea walk starts empty. The shorter return test starts with a full cup, a fox and the recovered bell. It also tests old saves without a record of the conversation.

For the web version, start with the same build. Both commands below hold the first request for Yui’s voice open. Dismiss her question and let the download finish. Listen for silence. Talk again and take the board. The second run returns an HTTP 503 error for the recording. Check the caption and the single board in inventory.

```sh
node roam/web.cjs
node production/web-visit.cjs dist /tmp/tea/voice --keeper
node production/web-visit.cjs dist /tmp/tea/missing --keeper --faults
```

## What changed on the riverbank

The first wider landing put a block in the way when diving for the bell. The bridge now ends at its old edge. The lamps sit down by the water. Swim underneath from the landing and climb out at the other end. Then edit the bank and check the diverted stream.

[The timing log](tea-timings.json) covers six recordings of the tea trip, the fox and Moss on the same build. On an Apple M5 the longest interval between animation callbacks was 16.8 ms. The first visit now includes the walk back across the bridge, so the recording runs about 17 seconds longer than the earlier one. The narrow view used touch emulation on the Mac. We still need a phone run.

## Watch for the stamp

While Moss is still talking, break the cedar beside him. On desktop the first stamp used to cover his line. It now waits for him to finish. Look down and the pickup hint still tells you where to find the log. Switching views during a reply also clears the block outline until you can edit again. The desktop lesson test caught the overlap on the previous build and passed on the return run.
