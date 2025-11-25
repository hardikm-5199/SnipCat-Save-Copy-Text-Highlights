let savedSnippets = [];

// Create toolbar UI
function createToolbar() {
  const toolbar = document.createElement("div");
  toolbar.id = "ts-toolbar";

  const filenameInput = document.createElement("input");
  filenameInput.type = "text";
  filenameInput.placeholder = "Filename (optional)";
  filenameInput.id = "ts-filename";

  const saveBtn = document.createElement("button");
  saveBtn.textContent = "💾 Save Highlight";
  saveBtn.onclick = saveCurrentSelection;

  const copyBtn = document.createElement("button");
  copyBtn.textContent = "📋 Copy All";
  copyBtn.onclick = () => {
    if (savedSnippets.length === 0) return alert("Nothing to copy.");
    navigator.clipboard.writeText(savedSnippets.join("\n\n")).then(() => {
      alert("Copied all snippets!");
    });
  };

  const downloadBtn = document.createElement("button");
  downloadBtn.textContent = "📥 Download TXT";
  downloadBtn.onclick = () => downloadTxt(filenameInput.value);

  const clearBtn = document.createElement("button");
  clearBtn.textContent = "❌ Clear";
  clearBtn.onclick = () => {
    savedSnippets = [];
    updatePreviewList();
    saveToStorage();
    alert("Cleared all snippets.");
  };

  const previewList = document.createElement("ul");
  previewList.id = "ts-preview";

  toolbar.appendChild(filenameInput);
  toolbar.appendChild(saveBtn);
  toolbar.appendChild(copyBtn);
  toolbar.appendChild(downloadBtn);
  toolbar.appendChild(clearBtn);
  toolbar.appendChild(previewList);

  document.body.appendChild(toolbar);
  makeToolbarDraggable(toolbar);

  createToggleButton(toolbar); // 👈 add toggle after toolbar is created
}

// Floating 🐾 toggle button
function createToggleButton(toolbar) {
  const toggleBtn = document.createElement("button");
  toggleBtn.id = "ts-toggle-btn";
  toggleBtn.textContent = "🐾";
  document.body.appendChild(toggleBtn);

  toggleBtn.onclick = () => {
    toolbar.classList.toggle("ts-hidden");
  };
}

// Save current selection
function saveCurrentSelection() {
  const selection = window.getSelection().toString().trim();
  if (selection) {
    savedSnippets.push(selection);
    updatePreviewList();
    saveToStorage();
    console.log(`Saved: "${selection}"`);
  }
}

// Timestamp for default filename
function getTimestamp() {
  const now = new Date();
  return now.toISOString().replace(/[:.]/g, "-");
}

// Download as TXT
function downloadTxt(name) {
  if (savedSnippets.length === 0) return alert("Nothing to download.");

  const content = savedSnippets.join("\n\n");
  const baseName = name.trim() || `snippets-${getTimestamp()}`;
  const fileName = `${baseName}.txt`;

  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();

  URL.revokeObjectURL(url);
}

// Update preview list
function updatePreviewList() {
  const list = document.getElementById("ts-preview");
  list.innerHTML = "";

  savedSnippets.forEach((text, index) => {
    const item = document.createElement("li");

    const span = document.createElement("span");
    span.textContent = `${index + 1}. ${text}`;

    const delBtn = document.createElement("button");
    delBtn.className = "ts-delete";
    delBtn.textContent = "✖";
    delBtn.onclick = () => {
      savedSnippets.splice(index, 1);
      updatePreviewList();
      saveToStorage();
    };

    item.appendChild(span);
    item.appendChild(delBtn);
    list.appendChild(item);
  });

  list.querySelectorAll("li").forEach((li, idx) => {
    li.setAttribute("draggable", "true");

    li.ondragstart = (e) => {
      e.dataTransfer.setData("text/plain", idx);
    };

    li.ondragover = (e) => {
      e.preventDefault();
      li.style.background = "#444";
    };

    li.ondragleave = () => {
      li.style.background = "";
    };

    li.ondrop = (e) => {
      const fromIndex = parseInt(e.dataTransfer.getData("text/plain"), 10);
      const toIndex = idx;
      if (fromIndex !== toIndex) {
        const movedItem = savedSnippets.splice(fromIndex, 1)[0];
        savedSnippets.splice(toIndex, 0, movedItem);
        updatePreviewList();
        saveToStorage();
      }
    };
  });
}

// Save to Chrome storage
function saveToStorage() {
  chrome.storage.local.set({ snippets: savedSnippets });
}

// Load from storage
function loadFromStorage() {
  chrome.storage.local.get(["snippets"], (result) => {
    if (result.snippets) {
      savedSnippets = result.snippets;
      updatePreviewList();
    }
  });
}

// Make draggable
function makeToolbarDraggable(toolbar) {
  let isDragging = false;
  let offsetX = 0, offsetY = 0;

  toolbar.style.position = "fixed";
  toolbar.style.cursor = "move";

  toolbar.addEventListener("mousedown", (e) => {
    if (e.target === toolbar) {
      isDragging = true;
      offsetX = e.clientX - toolbar.getBoundingClientRect().left;
      offsetY = e.clientY - toolbar.getBoundingClientRect().top;
    }
  });

  document.addEventListener("mousemove", (e) => {
    if (isDragging) {
      toolbar.style.left = `${e.clientX - offsetX}px`;
      toolbar.style.top = `${e.clientY - offsetY}px`;
      toolbar.style.right = "auto";
      toolbar.style.bottom = "auto";
    }
  });

  document.addEventListener("mouseup", () => {
    isDragging = false;
  });
}

// Keyboard shortcut
document.addEventListener("keydown", (e) => {
  const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
  const shortcutPressed = e.key.toLowerCase() === "s" && e.shiftKey && (isMac ? e.metaKey : e.ctrlKey);
  if (shortcutPressed) {
    e.preventDefault();
    saveCurrentSelection();
  }
});

// Init
createToolbar();
loadFromStorage();
