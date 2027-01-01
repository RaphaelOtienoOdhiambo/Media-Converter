var dropZone = document.getElementById("dropZone");
var fileInput = document.getElementById("fileInput");
var previewArea = document.getElementById("previewArea");
var imagePreview = document.getElementById("imagePreview");
var fileInfo = document.getElementById("fileInfo");
var controls = document.getElementById("controls");
var formatSelect = document.getElementById("formatSelect");
var widthInput = document.getElementById("widthInput");
var qualityRange = document.getElementById("qualityRange");
var qualityValue = document.getElementById("qualityValue");
var qualityRow = document.getElementById("qualityRow");
var convertBtn = document.getElementById("convertBtn");
var resultNote = document.getElementById("resultNote");

var loadedImage = null;
var originalFileName = "converted-image";
var originalFileSize = 0;

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

qualityRange.addEventListener("input", function() {
  qualityValue.textContent = qualityRange.value + "%";
});

formatSelect.addEventListener("change", function() {
  qualityRow.style.display = formatSelect.value === "image/png" ? "none" : "flex";
});

dropZone.addEventListener("click", function() { fileInput.click(); });

dropZone.addEventListener("dragover", function(e) {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", function() {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", function(e) {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  if (e.dataTransfer.files.length) {
    handleFile(e.dataTransfer.files[0]);
  }
});

fileInput.addEventListener("change", function(e) {
  if (e.target.files.length) {
    handleFile(e.target.files[0]);
  }
});

function handleFile(file) {
  if (!file.type.startsWith("image/")) {
    alert("Please select a valid image file.");
    return;
  }

  originalFileName = file.name.replace(/\.[^/.]+$/, "");
  originalFileSize = file.size;
  resultNote.style.display = "none";

  var reader = new FileReader();
  reader.onload = function(event) {
    var img = new Image();
    img.onload = function() {
      loadedImage = img;
      imagePreview.src = event.target.result;
      widthInput.value = img.width;
      fileInfo.textContent = file.name + " (" + img.width + " x " + img.height + " px, " + formatBytes(file.size) + ")";
      previewArea.style.display = "block";
      controls.style.display = "flex";
    };
    img.src = event.target.result;
  };

  reader.readAsDataURL(file);
}

convertBtn.addEventListener("click", function() {
  if (!loadedImage) return;

  var targetMime = formatSelect.value;
  var extension = targetMime === "image/jpeg" ? "jpg" : targetMime.split("/")[1];
  var quality = parseInt(qualityRange.value, 10) / 100;

  var targetWidth = parseInt(widthInput.value, 10);
  if (!targetWidth || targetWidth <= 0) {
    targetWidth = loadedImage.width;
  }
  var scale = targetWidth / loadedImage.width;
  var targetHeight = Math.round(loadedImage.height * scale);

  var canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  var ctx = canvas.getContext("2d");
  if (targetMime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(loadedImage, 0, 0, targetWidth, targetHeight);

  canvas.toBlob(function(blob) {
    resultNote.textContent = "Saved! New size: " + formatBytes(blob.size) + " (was " + formatBytes(originalFileSize) + ") - " + targetWidth + " x " + targetHeight + " px";
    resultNote.style.display = "block";

    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = originalFileName + "." + extension;
    link.click();
    URL.revokeObjectURL(link.href);
  }, targetMime, quality);
});
