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
var convertOnlyBtn = document.getElementById("convertOnlyBtn");
var compressBtn = document.getElementById("compressBtn");
var downloadBtn = document.getElementById("downloadBtn");
var resultNote = document.getElementById("resultNote");

var loadedImage = null;
var originalFileName = "converted-image";
var originalFileType = "image/jpeg";
var originalFileSize = 0;
var readyBlob = null;
var readyDownloadName = "converted-image.jpg";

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
  originalFileType = file.type || "image/jpeg";
  originalFileSize = file.size;
  readyBlob = null;
  resultNote.style.display = "none";
  downloadBtn.style.display = "none";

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

function processImage(targetMime, targetWidth, quality, actionLabel) {
  if (!loadedImage) return;

  var extension = targetMime === "image/jpeg" ? "jpg" : targetMime.split("/")[1];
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
    readyBlob = blob;
    readyDownloadName = originalFileName + "." + extension;
    imagePreview.src = URL.createObjectURL(blob);

    resultNote.textContent = actionLabel + " complete! New size: " + formatBytes(blob.size) + " (was " + formatBytes(originalFileSize) + ") - " + targetWidth + " x " + targetHeight + " px (" + extension.toUpperCase() + ")";
    resultNote.style.display = "block";
    downloadBtn.textContent = "Download " + readyDownloadName + " (" + formatBytes(blob.size) + ")";
    downloadBtn.style.display = "block";
  }, targetMime, quality);
}

// Button 1: Convert Format only (keeps original width & high 95% quality)
convertOnlyBtn.addEventListener("click", function() {
  var targetMime = formatSelect.value;
  processImage(targetMime, loadedImage.width, 0.95, "Format conversion");
});

// Button 2: Compress & Resize (applies Max Width & Quality slider, keeping original format unless changed)
compressBtn.addEventListener("click", function() {
  var widthVal = parseInt(widthInput.value, 10);
  var qualityVal = parseInt(qualityRange.value, 10) / 100;
  var mimeToUse = (originalFileType === "image/png" && qualityVal < 1) ? "image/jpeg" : originalFileType;
  if (formatSelect.value !== originalFileType) {
    mimeToUse = formatSelect.value;
  }
  processImage(mimeToUse, widthVal, qualityVal, "Compression & resize");
});

// Button 3: Download the processed file
downloadBtn.addEventListener("click", function() {
  if (!readyBlob) return;
  var link = document.createElement("a");
  link.href = URL.createObjectURL(readyBlob);
  link.download = readyDownloadName;
  link.click();
  URL.revokeObjectURL(link.href);
});
