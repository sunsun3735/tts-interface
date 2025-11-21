// --------------------------------------------------
// GLOBALS
// --------------------------------------------------
let audioList = [];
let shuffledList = [];
let currentIndex = 0;
let playCount = 0;
let participantID = "";
let responses = [];

// --------------------------------------------------
// SHUFFLE
// --------------------------------------------------
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// --------------------------------------------------
// LOAD audio_files.json
// --------------------------------------------------
async function loadAudioList() {
  const response = await fetch("audio_files.json");
  const data = await response.json();

  // merge Google + Polly
  audioList = [...data.google, ...data.polly];

  // map to correct folder paths
  audioList = audioList.map(item => {
    if (item.model === "GoogleTTS") {
      item.file = `audio/google_audio/${item.filename}`;
    } else {
      item.file = `audio/polly_audio/${item.filename}`;
    }
    return item;
  });

  // randomize
  shuffledList = shuffle([...audioList]);

  // LIMIT TO 30 SAMPLES PER PARTICIPANT
  shuffledList = shuffledList.slice(0, 30);

  console.log("Final session list:", shuffledList);
}

// --------------------------------------------------
// TOKEN
// --------------------------------------------------
function generateToken() {
  return "P-" + Math.random().toString(36).substring(2, 10).toUpperCase();
}

// --------------------------------------------------
// START TEST
// --------------------------------------------------
async function startTest() {
  participantID = generateToken();

  await loadAudioList();

  document.getElementById("demographics-screen").classList.add("hidden");
  document.getElementById("question-screen").classList.remove("hidden");

  loadNextAudio();
}

// --------------------------------------------------
// LOAD NEXT AUDIO
// --------------------------------------------------
function loadNextAudio() {
  if (currentIndex >= shuffledList.length) {
    endTest();
    return;
  }

  const item = shuffledList[currentIndex];
  playCount = 0;

  // load audio
  const audio = document.getElementById("audio-player");
  audio.src = item.file;
  audio.load();

  // show name + progress
  document.getElementById("name-label").innerText =
    `${item.name} (${item.model})`;

  document.getElementById("progress-count").innerText =
    `Clip ${currentIndex + 1} of ${shuffledList.length}`;

  document.getElementById("play-count").innerText = `Plays: 0/3`;

  // playback limiter
  audio.onplay = () => {
    if (playCount >= 3) {
      audio.pause();
      alert("Playback limit reached.");
    } else {
      playCount++;
      document.getElementById("play-count").innerText =
        `Plays: ${playCount}/3`;
    }
  };

  // clear previous answers
  document.getElementById("accuracySelect").value = "";
  document.getElementById("naturalnessSelect").value = "";
  document.getElementById("confidenceSelect").value = "";
  document.getElementById("commentInput").value = "";
}

// --------------------------------------------------
// SAVE RESPONSE
// --------------------------------------------------
function submitResponse() {
  const accuracy = document.getElementById("accuracySelect").value;
  const naturalness = document.getElementById("naturalnessSelect").value;
  const confidence = document.getElementById("confidenceSelect").value;
  const comment = document.getElementById("commentInput").value.trim();

  if (!accuracy || !naturalness || !confidence) {
    alert("Please fill out correctness, naturalness, and confidence.");
    return;
  }

  const item = shuffledList[currentIndex];

  responses.push({
    participant_id: participantID,
    age: window.participantData.age,
    gender: window.participantData.gender,
    ethnicity: window.participantData.ethnicity,

    id: item.id,
    name: item.name,
    group: item.group,
    model: item.model,
    filename: item.filename,

    accuracy,
    naturalness,
    confidence,
    comment,

    plays_used: playCount,
    timestamp: new Date().toISOString()
  });

  currentIndex++;
  loadNextAudio();
}

// --------------------------------------------------
// END TEST
// --------------------------------------------------
function endTest() {
  // Save CSV to downloads folder for researcher
  const headers = Object.keys(responses[0]);
  const csvRows = [
    headers.join(","),
    ...responses.map(r => headers.map(h => JSON.stringify(r[h] ?? "")).join(","))
  ];

  const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `tts_responses_${participantID}.csv`;
  a.click();
  URL.revokeObjectURL(url);

  document.getElementById("question-screen").classList.add("hidden");
  document.getElementById("end-screen").classList.remove("hidden");
}
