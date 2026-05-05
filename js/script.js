const INITIAL_STATE = {
  phase: "groups", // 'groups', 'knockout'
  groupsLocked: false,
  activeKnockoutRound: "quarters", // 'quarters', 'semis', 'final', 'complete'
  groups: {
    A: {
      teams: ["Brazil", "Italy", "Switzerland", "Spain"],
      matches: [],
      standings: [],
    },
    B: {
      teams: ["England", "Portugal", "USA", "Germany"],
      matches: [],
      standings: [],
    },
    C: {
      teams: ["Argentina", "Japan", "Mexico", "Poland"],
      matches: [],
      standings: [],
    },
    D: {
      teams: ["France", "Australia", "Denmark", "Netherlands"],
      matches: [],
      standings: [],
    },
  },
  knockout: { quarters: [], semis: [], final: [], champion: null },
};
// flags object
const flags = {
  Brazil: "br",
  Italy: "it",
  Switzerland: "ch",
  Spain: "es",
  England: "gb-eng",
  Portugal: "pt",
  USA: "us",
  Germany: "de",
  Argentina: "ar",
  Japan: "jp",
  Mexico: "mx",
  Poland: "pl",
  France: "fr",
  Australia: "au",
  Denmark: "dk",
  Netherlands: "nl",
};

//randomize the match order
const shuffleArray = (arr) => {
  return arr.sort(() => Math.random() - 0.5);
};

//pairing up teams
const initTournament = (data) => {
  for (let g in data.groups) {
    let t = data.groups[g].teams;
    let m = [];
    for (let i = 0; i < t.length; i++) {
      for (let j = i + 1; j < t.length; j++) {
        m.push({ t1: t[i], t2: t[j], s1: null, s2: null });
      }
    }
    data.groups[g].matches = shuffleArray(m);
  }
  return data;
};

//load data from browser localstorage
let state =
  JSON.parse(localStorage.getItem("wc_local_storage")) ||
  initTournament(INITIAL_STATE);

//save data in the browsers local storage
const save = () => {
  localStorage.setItem("wc_local_storage", JSON.stringify(state));
};

const main = document.getElementById("app-container");

const renderApp = () => {
  main.innerHTML = "";

  renderGroupSection();

  if (state.knockout.quarters.length > 0)
    renderKnockoutRound("quarters", "Quarter Finals");

  if (state.knockout.semis.length > 0)
    renderKnockoutRound("semis", "Semi Finals");

  if (state.knockout.final.length > 0)
    renderKnockoutRound("final", "The Grand Final");

  if (state.knockout.champion) renderChampionHero();

  renderFloatingButton();

  document.getElementById("btn-reset").innerHTML =
    "<span>↺</span> Reset Tournament";
};

//Renders Groups stage
const renderGroupSection = () => {
  main.innerHTML += `<h2 class="phase-header">Group Stage</h2>`;
  const grid = document.createElement("div");
  grid.className = "groups-grid";

  for (let gName in state.groups) {
    const group = state.groups[gName];
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `<h2>GROUP ${gName}</h2>`;

    group.matches.forEach((m, i) => {
      card.appendChild(
        createMatchRow(m, "groups", gName, i, state.groupsLocked),
      );
    });

    if (state.groupsLocked) {
      let table = `<table class="standings-table"><tr><th>Team</th><th>GD</th><th>Pts</th></tr>`;
      group.standings.forEach((t, idx) => {
        table += `<tr class="${idx < 2 ? "winner-row" : ""}"><td>${
          t.team
        }</td><td>${t.gd}</td><td>${t.pts}</td></tr>`;
      });
      card.innerHTML += table + `</table>`;
    }
    grid.appendChild(card);
  }
  main.appendChild(grid);
};

//renders knockout stages
const renderKnockoutRound = (key, title) => {
  main.innerHTML += `<h2 class="phase-header">${title}</h2>`;
  const container = document.createElement("div");
  container.style.maxWidth = "700px";
  container.style.margin = "0 auto";

  const card = document.createElement("div");
  card.className = "card";
  const isLocked = state.activeKnockoutRound !== key;

  state.knockout[key].forEach((m, i) => {
    card.appendChild(createMatchRow(m, "knockout", key, i, isLocked));
  });
  container.appendChild(card);
  main.appendChild(container);
};

//create the HTML for a single game
const createMatchRow = (m, type, cat, idx, locked) => {
  const row = document.createElement("div");
  row.className = "match-row";

  const team1Name = m.t1 || m.team1;
  const team2Name = m.t2 || m.team2;

  const flag1 = `<img src="https://flagcdn.com/w20/${flags[team1Name]}.png" alt="${team1Name}" class="team-flag">`;
  const flag2 = `<img src="https://flagcdn.com/w20/${flags[team2Name]}.png" alt="${team2Name}" class="team-flag">`;

  row.innerHTML = `
        <span class="team-label">${flag1} ${team1Name}</span>
        <input type="number" min="0" value="${m.s1 ?? m.score1 ?? ""}" ${
          locked ? "readonly" : ""
        } 
               oninput="updateVal('${type}','${cat}',${idx},1,this.value)">
        <span style="margin: 0 10px; opacity: 0.5;">VS</span>
        <input type="number" min="0" value="${m.s2 ?? m.score2 ?? ""}" ${
          locked ? "readonly" : ""
        } 
               oninput="updateVal('${type}','${cat}',${idx},2,this.value)">
        <span class="team-label right">${team2Name} ${flag2}</span>
    `;
  return row;
};

//handle user input
const updateVal = (type, cat, idx, tNum, val) => {
  let v = val === "" ? null : parseInt(val);
  if (v !== null && v < 0) {
    v = 0;
    event.target.value = 0;
  }
  if (type === "groups") state.groups[cat].matches[idx][`s${tNum}`] = v;
  else state.knockout[cat][idx][`score${tNum}`] = v;
  save();
};

const renderFloatingButton = () => {
  if (state.activeKnockoutRound === "complete") return;

  const cont = document.createElement("div");
  cont.className = "advance-container";
  const btn = document.createElement("button");
  btn.className = "btn-advance";
  btn.innerText = state.groupsLocked
    ? `Advance to next round`
    : `Lock Group Stage`;
  btn.onclick = state.groupsLocked ? advanceKnockout : lockGroups;
  cont.appendChild(btn);
  main.appendChild(cont);
};

//checking the state of the groups stage
const lockGroups = () => {
  // Validate
  for (let g in state.groups) {
    if (state.groups[g].matches.some((m) => m.s1 === null || m.s2 === null))
      return alert("Please fill all group scores!");
  }

  // Calculate Standings
  for (let g in state.groups) {
    let stats = {};
    state.groups[g].teams.forEach(
      (t) => (stats[t] = { team: t, pts: 0, gd: 0 }),
    );
    state.groups[g].matches.forEach((m) => {
      stats[m.t1].gd += m.s1 - m.s2;
      stats[m.t2].gd += m.s2 - m.s1;
      if (m.s1 > m.s2) stats[m.t1].pts += 3;
      else if (m.s2 > m.s1) stats[m.t2].pts += 3;
      else {
        stats[m.t1].pts += 1;
        stats[m.t2].pts += 1;
      }
    });
    state.groups[g].standings = Object.values(stats).sort(
      (a, b) => b.pts - a.pts || b.gd - a.gd,
    );
  }

  const A = state.groups.A.standings;
  const B = state.groups.B.standings;
  const C = state.groups.C.standings;
  const D = state.groups.D.standings;

  state.knockout.quarters = [
    { team1: A[0].team, team2: B[1].team, score1: null, score2: null },
    { team1: C[0].team, team2: D[1].team, score1: null, score2: null },
    { team1: B[0].team, team2: A[1].team, score1: null, score2: null },
    { team1: D[0].team, team2: C[1].team, score1: null, score2: null },
  ];

  state.groupsLocked = true;
  save();
  renderApp();
  setTimeout(() => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }, 100);
};

//move through knockout stages
const advanceKnockout = () => {
  const round = state.activeKnockoutRound;
  const matches = state.knockout[round];
  if (matches.some((m) => m.score1 === null || m.score1 === m.score2))
    return alert("Fill all scores (Draws not allowed)!");

  const winners = matches.map((m) => (m.score1 > m.score2 ? m.team1 : m.team2));

  if (round === "quarters") {
    state.knockout.semis = [
      { team1: winners[0], team2: winners[1], score1: null, score2: null },
      { team1: winners[2], team2: winners[3], score1: null, score2: null },
    ];
    state.activeKnockoutRound = "semis";
  } else if (round === "semis") {
    state.knockout.final = [
      { team1: winners[0], team2: winners[1], score1: null, score2: null },
    ];
    state.activeKnockoutRound = "final";
  } else {
    state.knockout.champion = winners[0];
    state.activeKnockoutRound = "complete";
  }
  save();
  renderApp();
  setTimeout(
    () =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }),
    100,
  );
};

//render champion
const renderChampionHero = () => {
  // 1. Clean up any existing champion section if it exists
  const existingHero = document.querySelector(".champion-hero");
  if (existingHero) existingHero.remove();

  const hero = document.createElement("div");
  hero.className = "champion-hero show";

  // 2. Generate Professional "Gold Leaf" Confetti (Confined to this section)
  for (let i = 0; i < 60; i++) {
    const flake = document.createElement("div");
    flake.className = "rain-item";

    flake.style.left = Math.random() * 100 + "%";
    flake.style.top = "-20px"; // Start from the top of the section
    flake.style.animation = `rainFallSection ${2 + Math.random() * 2}s linear infinite`;
    flake.style.animationDelay = Math.random() * 3 + "s";

    flake.style.background = Math.random() > 0.5 ? "var(--gold)" : "#ffffff";
    hero.appendChild(flake);
  }

  const championName = state.knockout.champion;
  const flagCode = flags[championName];

  // 3. The Final Layout
  hero.innerHTML += `
    <div class="champ-card">
      <span class="champ-label">WORLD CHAMPIONS</span>
      
      <img src="css/tournaments.svg" 
           class="trophy-img" 
           alt="FIFA World Cup Trophy">
      
      <div class="champ-name-wrapper" style="display: flex; flex-direction: column; align-items: center; gap: 30px; margin-top: 20px;">
        <img src="https://flagcdn.com/w160/${flagCode}.png" class="champ-flag-icon">
        <h1 class="champion-name">${championName}</h1>
      </div>
    </div>
  `;

  // 4. Append to the main content so it shows AFTER the matches
  // Assuming 'main' is your global container for the project
  document.querySelector("main").appendChild(hero);

  // 5. Scroll smoothly to the celebration
  setTimeout(() => {
    hero.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 150);
};

//reset button
document.getElementById("btn-reset").onclick = () => {
  localStorage.clear();
  location.reload();
};

renderApp();
