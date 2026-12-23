// app.js - Industrial Brutalist UI Logic

document.addEventListener("DOMContentLoaded", () => {
  // Check if we need to show onboarding
  const hasOnboarded = sessionStorage.getItem("karkhana_onboarded");
  
  if (!hasOnboarded) {
    runBootSequence();
  } else {
    // Skip boot, load directly
    document.getElementById("overlay").style.display = "none";
    document.getElementById("app").style.display = "grid";
    document.getElementById("app").style.opacity = 1;
    
    const savedRole = sessionStorage.getItem("karkhana_role") || "UNKNOWN";
    applyRoleSettings(savedRole);
  }
});

function runBootSequence() {
  const terminal = document.getElementById("bootTerminal");
  const roleSelection = document.getElementById("roleSelection");
  const status = document.getElementById("bootStatus");
  
  const bootLogs = [
    "KERNEL BOOT: OK",
    "INITIALIZING SECURE ENCLAVE...",
    "CHECKING AIR-GAP STATUS: VERIFIED DISCONNECTED",
    "DETECTING HARDWARE...",
    "GPU 0: NVIDIA RTX 4090 24GB [ONLINE]",
    "SCANNING LOCAL MODELS...",
    "FOUND: QWEN_32B_Q4 (18.2GB)",
    "FOUND: LLAMA_3_8B (4.6GB)",
    "MOUNTING KNOWLEDGE BASE (/var/data/sops) ... OK",
    "SYSTEM READY."
  ];
  
  let i = 0;
  function addLog() {
    if (i < bootLogs.length) {
      const line = document.createElement("div");
      line.className = "terminal-line out";
      line.textContent = "> " + bootLogs[i];
      terminal.appendChild(line);
      terminal.scrollTop = terminal.scrollHeight;
      i++;
      setTimeout(addLog, Math.random() * 300 + 100);
    } else {
      status.textContent = "AWAITING AUTHORIZATION";
      status.className = "red blink";
      roleSelection.style.display = "block";
    }
  }
  
  setTimeout(addLog, 500);
}

window.selectRole = function(role) {
  sessionStorage.setItem("karkhana_onboarded", "true");
  sessionStorage.setItem("karkhana_role", role);
  
  // Fake the workstation setup animation
  const overlay = document.getElementById("overlay");
  overlay.innerHTML = `
    <div style="font-size:24px; font-weight:700;" class="blink">[ CONFIGURING WORKSTATION ]</div>
    <div id="setupLog" style="margin-top:20px; color:var(--dim-color);"></div>
  `;
  
  const setupLog = document.getElementById("setupLog");
  setTimeout(() => setupLog.textContent = "> LOADING MODELS...", 500);
  setTimeout(() => setupLog.textContent = "> QUERYING KNOWLEDGE BASE...", 1200);
  setTimeout(() => setupLog.textContent = "> CONNECTING SECURE SANDBOX...", 1900);
  
  setTimeout(() => {
    // Fade out overlay, fade in app
    gsap.to(overlay, { opacity: 0, duration: 0.5, onComplete: () => {
      overlay.style.display = "none";
      const app = document.getElementById("app");
      app.style.display = "grid";
      gsap.to(app, { opacity: 1, duration: 0.5 });
      applyRoleSettings(role);
    }});
  }, 2600);
};

function applyRoleSettings(role) {
  document.getElementById("currentUserRole").textContent = role;
  
  const adminControls = document.getElementById("adminTaskControls");
  const modelIndicator = document.getElementById("modelIndicator");
  
  if (role === 'admin') {
    adminControls.style.display = "block";
    modelIndicator.textContent = "MODEL: QWEN_32B_Q4 (PLANNER)";
  } else if (role === 'inspection_engineer') {
    adminControls.style.display = "none";
    modelIndicator.textContent = "MODEL: VISION_OCR_8B";
  } else {
    adminControls.style.display = "none";
    modelIndicator.textContent = "MODEL: CODE_LLAMA_13B";
  }
}

// Chat Input Logic (Mocking the Assistant)
document.getElementById("sendBtn").addEventListener("click", handleChatInput);
document.getElementById("chatInput").addEventListener("keypress", (e) => {
  if (e.key === "Enter") handleChatInput();
});

function handleChatInput() {
  const input = document.getElementById("chatInput");
  const val = input.value.trim();
  if (!val) return;
  
  appendChat("USER", val);
  input.value = "";
  
  // Simulate Agent thinking and responding
  setTimeout(() => {
    appendChat("SYSTEM_AGENT", "ACKNOWLEDGED. Planning task execution...");
    
    setTimeout(() => {
      appendSandboxLog("cmd", `Agent requested execution for: ${val}`);
      appendSandboxLog("out", "Compiling internal tool chain...");
      appendSandboxLog("out", "Running calculations...");
      
      setTimeout(() => {
        appendSandboxLog("out", "Task completed successfully. Sandbox state saved.");
        appendChat("SYSTEM_AGENT", "Task execution complete. Results are available in your local file directory.");
      }, 1500);
      
    }, 1000);
    
  }, 600);
}

function appendChat(role, text) {
  const history = document.getElementById("chatHistory");
  const msg = document.createElement("div");
  msg.className = "chat-msg";
  msg.innerHTML = `
    <span class="msg-role">${role}</span>
    <div class="msg-content ${role === 'SYSTEM_AGENT' ? 'agent' : ''}">${text}</div>
  `;
  history.appendChild(msg);
  history.scrollTop = history.scrollHeight;
}

function appendSandboxLog(type, text) {
  const log = document.getElementById("sandboxLog");
  const line = document.createElement("div");
  line.className = `terminal-line ${type}`;
  line.textContent = text;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}
