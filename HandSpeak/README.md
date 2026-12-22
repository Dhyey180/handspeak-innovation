# HandSpeak

This local project is built from the HandSpeak Innovators PS 325 proposal and the supplied FinalCVMU project. It includes the two original model files, 151 animated MP4 clips and 26 letter guides. Run the copy in this folder. You can leave the old project untouched.

## Windows quick start

1. Extract the entire ZIP into a writable local folder. Never run the launcher inside the compressed archive.
2. Connect to the internet for setup. Double-click START.bat. Python 3.10 or later is required. The launcher uses Flask 3.1 if present. Otherwise it installs Flask in this project's .packages directory. It does not install TensorFlow into your Python environment.
3. Keep the console open. If the browser does not open, paste the local URL shown in the console into Chrome. The server uses 127.0.0.1 on port 5173 or the next available port. Close the console or press Ctrl+C to stop.
4. Open Help. The hand tracker and OpenCV download in the background on first use. Wait for Installed. Check the internet and press Retry camera setup if necessary. Test model with L runs the actual bundled network on fixed example points even without camera files.
5. If you use VS Code, open this folder and run `python run.py` in the terminal after installing requirements with `python -m pip install -r requirements.txt`. Opening the HTML file on its own will not run the application.

## A quick demonstration

- Choose Text to sign. Click “Hello, how are you?” to see Hello, How and You. Select a chip to replay one clip. Change playback speed to 0.5× to study a movement. Try “My name is Dhyey” for fingerspelling or “Thank you” for a phrase. English letters and digits are supported. Type names in Latin characters.
- Dictate uses your browser's English speech recognition. It can require internet and microphone permission. Speak reads the editable transcript with the system's speech synthesis voices.
- Choose Sign to text, then Letters and Start camera. Allow access when prompted. Hold a clear upright L pose with the thumb and index extended. Use one hand, a plain background and even light. Lower the hand briefly before repeating a letter. Use Space or the keys to correct the transcript. Quick signs has a wave shortcut for Hello, I love you, Thumbs up and Peace. These are separate from alphabet mode.
- Choose Learn. Search across all clips, control playback and mark lessons complete. Choose Practice for alphabet and number matching or Video quiz for a ten-question self-assessment. Correct answers add lessons to your progress. The stability bar measures elapsed hold time and sample count. It is not an accuracy estimate.
- Personal signs works offline with the local camera. Keep the outlined square empty and press Set background. Keep the camera still. Place a single hand inside the square, name the pose and select Teach. Teach two or three examples per sign with different hand positions. Templates are simple silhouettes and depend heavily on lighting. Clear samples removes them. Use this mode for custom gestures, not to grade a sign language.

## What runs where

- React 18.3.1 is included locally. The interface source is in src/Interface.jsx and its browser-ready version is in web/ui.js. The launcher requires no JavaScript build step. For UI development use Node and TypeScript, install TypeScript locally and run `node rebuild.cjs`.
- Flask handles media range requests and the application API. The original Python project used Flask, so this version uses one server. It does not need the old community site, a database or Django. No accounts are required.
- language.py preserves useful phrases and negation, normalizes a small set of English contractions and uses the NLTK Porter stemmer to match inflections. It can insert approximate time clues. Words outside the video vocabulary use fingerspelling. This is a word-to-clip aid. It cannot parse unrestricted signed or spoken language or guarantee grammatical translation.
- MediaPipe Hand Landmarker locates 21 points in browser video. OpenCV.js rasterizes a normalized 400 × 400 skeleton with Canvas fallback. The TensorFlow.js network uses the original Keras H5 weights. weights.py checks the known files, reads 16 contiguous tensors and cross-checks samples against the FP16 TFLite export. The TFLite file is a second representation of the model. The eight outputs describe shape groups. Geometry and recent motion distinguish letters within and across groups. Number and quick-sign modes use landmark rules. Similar shapes, especially tightly folded fingers, J and Z motion, and incomplete hands can produce errors. The original animated vocabulary and letter guide sources may differ in regional conventions.
- This is an educational prototype. It does not recognize arbitrary sentences, two-handed grammar, facial expressions or every sign in the 151-video library from the camera. No general accuracy percentage has been established.
- The source remains local. Camera processing stays inside the browser. The app saves learning progress and up to 100 personal pose masks in localStorage for this browser and port. Text is sent to the local Flask process. Dictation may send audio to a browser service. Use typed input for offline work. There is no remote account, community chat or analytics service.
- Optional Google Cloud Speech-to-Text v1 uses the server environment variable HANDSPEAK_GOOGLE_SPEECH_KEY for a configured Google Cloud project. Restart the server after configuration. The extra checkbox opts in to sending a short recording to Google. This service may incur costs. No key is included. The basic app does not require it. Never paste a secret into the source or share it in a ZIP.

## Setup and troubleshooting

Camera assets are downloaded on first run from the official Google model host and versioned npm CDN paths listed in vision_assets.py. The server verifies hashes before caching files in web/vision. If setup fails, check the connection, write access and Help. English text playback, learning, quizzes, personal templates and the L model check can still run with the local server. The automatic hand tracker needs its cached files. Camera access requires localhost or a secure context. Close competing camera applications and check Windows and browser permissions. For slow laptops, keep only one camera tab open.

## Verification

Run `python -B -m unittest discover -s tests -v` from this folder. With Node available, also run `node tests/gesture.cjs`. The Python suite checks all media routes, model consistency, language handling, input rejection and a simulated speech adapter. The JS suite checks pose normalization, repeat suppression and example landmarks. Use Help → Test model with L for a browser inference check. A passing fixture confirms the software path only. Field-test recognition with real signers before relying on it.

## Sources and notices

The project assets and model exports come from the supplied FinalCVMU folder and archive. Verify redistribution rights before publishing them. Third-party components retain their respective licenses.

- React and ReactDOM include their MIT licenses in web/vendor.
- TensorFlow.js 4.22.0 is distributed under Apache 2.0. NLTK 3.9.2 includes the original stem/porter.py and stem/api.py with minimal local package initializers. See nltk/LICENSE.txt for the Apache 2.0 text.
- MediaPipe Tasks Vision and OpenCV.js are fetched as versioned browser builds. Resource URLs and integrity hashes are in vision_assets.py.
- The sample landmark tests use points derived from the public MediaPipe examples under https://storage.googleapis.com/mediapipe-assets/ with filenames thumb_up.jpg, pointing_up.jpg, victory.jpg and fist.jpg. The fixed L fixture is a synthetic test pose.
- Technical references include https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js , https://js.tensorflow.org/api/latest/ and https://cloud.google.com/speech-to-text/docs/v1/speech-to-text-requests .

