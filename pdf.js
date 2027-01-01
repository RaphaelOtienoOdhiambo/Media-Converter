pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

var tabImgToPdf = document.getElementById("tabImgToPdf");
var tabPdfToImg = document.getElementById("tabPdfToImg");
var panelImgToPdf = document.getElementById("panelImgToPdf");
var panelPdfToImg = document.getElementById("panelPdfToImg");

tabImgToPdf.addEventListener("click", function() {
  tabImgToPdf.classList.add("active");
  tabPdfToImg.classList.remove("active");
  panelImgToPdf.classList.add("active");
  panelPdfToImg.classList.remove("active");
});

tabPdfToImg.addEventListener("click", function() {
  tabPdfToImg.classList.add("active");
  tabImgToPdf.classList.remove("active");
  panelPdfToImg.classList.add("active");
  panelImgToPdf.classList.remove("active");
});

var imgDropZone = document.getElementById("imgDropZone");
var imgInput = document.getElementById("imgInput");
var imgControls = document.getElementById("imgControls");
var imgCountText = document.getElementById("imgCountText");
var makePdfBtn = document.getElementById("makePdfBtn");
var imgStatus = document.getElementById("imgStatus");
var selectedImages = [];
var imgPdfPreviewBox = document.getElementById("imgPdfPreviewBox");
var imgPdfPreviewFrame = document.getElementById("imgPdfPreviewFrame");
var downloadImgPdfBtn = document.getElementById("downloadImgPdfBtn");
var readyImgPdfBlob = null;

downloadImgPdfBtn.addEventListener("click", function() {
  if (!readyImgPdfBlob) return;
  var link = document.createElement("a");
  link.href = URL.createObjectURL(readyImgPdfBlob);
  link.download = "AllFileConverter-Photos.pdf";
  link.click();
  URL.revokeObjectURL(link.href);
});


imgDropZone.addEventListener("click", function() { imgInput.click(); });
imgDropZone.addEventListener("dragover", function(e) { e.preventDefault(); imgDropZone.classList.add("dragover"); });
imgDropZone.addEventListener("dragleave", function() { imgDropZone.classList.remove("dragover"); });
imgDropZone.addEventListener("drop", function(e) {
  e.preventDefault();
  imgDropZone.classList.remove("dragover");
  handleImageFiles(e.dataTransfer.files);
});
imgInput.addEventListener("change", function(e) { handleImageFiles(e.target.files); });

function isValidPhoto(file) {
  var name = file.name.toLowerCase();
  return file.type.startsWith("image/") || name.endsWith(".heic") || name.endsWith(".heif");
}

function handleImageFiles(fileList) {
  selectedImages = Array.from(fileList).filter(isValidPhoto);
  if (!selectedImages.length) {
    alert("Please select at least one valid photo file.");
    return;
  }
  imgCountText.textContent = selectedImages.length + " photo(s) selected";
  imgControls.style.display = "flex";
  imgStatus.textContent = "";
  imgPdfPreviewBox.style.display = "none";
  downloadImgPdfBtn.style.display = "none";
  readyImgPdfBlob = null;

}

makePdfBtn.addEventListener("click", async function() {
  if (!selectedImages.length) return;
  makePdfBtn.disabled = true;
  imgStatus.textContent = "Building your PDF...";

  try {
    var jsPDF = window.jspdf.jsPDF;
    var pdf = null;

    for (var i = 0; i < selectedImages.length; i++) {
      imgStatus.textContent = "Processing photo " + (i + 1) + " of " + selectedImages.length + "...";
      var fileToRead = selectedImages[i];
      var lowerName = fileToRead.name.toLowerCase();

      if (lowerName.endsWith(".heic") || lowerName.endsWith(".heif")) {
        var convertedBlob = await heic2any({ blob: fileToRead, toType: "image/jpeg", quality: 0.92 });
        fileToRead = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
      }

      var dataUrl = await readFileAsDataURL(fileToRead);
      var img = await loadImage(dataUrl);

      var orientation = img.width > img.height ? "l" : "p";
      if (i === 0) {
        pdf = new jsPDF({ orientation: orientation, unit: "px", format: [img.width, img.height] });
      } else {
        pdf.addPage([img.width, img.height], orientation);
      }

      var canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      var cleanJpeg = canvas.toDataURL("image/jpeg", 0.92);

      pdf.addImage(cleanJpeg, "JPEG", 0, 0, img.width, img.height);
    }

    readyImgPdfBlob = pdf.output("blob");
imgPdfPreviewFrame.src = URL.createObjectURL(readyImgPdfBlob);
imgPdfPreviewBox.style.display = "block";
downloadImgPdfBtn.textContent = "Download AllFileConverter-Photos.pdf";
downloadImgPdfBtn.style.display = "block";
imgStatus.textContent = "Done! Preview your PDF below or click Download.";

  } catch (err) {
    console.error(err);
    imgStatus.textContent = "Something went wrong creating the PDF.";
  } finally {
    makePdfBtn.disabled = false;
  }
});

function readFileAsDataURL(file) {
  return new Promise(function(resolve, reject) {
    var reader = new FileReader();
    reader.onload = function() { resolve(reader.result); };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise(function(resolve, reject) {
    var img = new Image();
    img.onload = function() { resolve(img); };
    img.onerror = reject;
    img.src = src;
  });
}

var pdfDropZone = document.getElementById("pdfDropZone");
var pdfInput = document.getElementById("pdfInput");
var pdfControls = document.getElementById("pdfControls");
var pdfNameText = document.getElementById("pdfNameText");
var pdfImgFormat = document.getElementById("pdfImgFormat");
var extractPagesBtn = document.getElementById("extractPagesBtn");
var pdfStatus = document.getElementById("pdfStatus");
var pageGrid = document.getElementById("pageGrid");
var selectedPdf = null;

pdfDropZone.addEventListener("click", function() { pdfInput.click(); });
pdfDropZone.addEventListener("dragover", function(e) { e.preventDefault(); pdfDropZone.classList.add("dragover"); });
pdfDropZone.addEventListener("dragleave", function() { pdfDropZone.classList.remove("dragover"); });
pdfDropZone.addEventListener("drop", function(e) {
  e.preventDefault();
  pdfDropZone.classList.remove("dragover");
  if (e.dataTransfer.files.length) handlePdfFile(e.dataTransfer.files[0]);
});
pdfInput.addEventListener("change", function(e) {
  if (e.target.files.length) handlePdfFile(e.target.files[0]);
});

function handlePdfFile(file) {
  if (file.type !== "application/pdf") {
    alert("Please select a valid PDF file.");
    return;
  }
  selectedPdf = file;
  pdfNameText.textContent = file.name;
  pdfControls.style.display = "flex";
  pdfStatus.textContent = "";
  pageGrid.innerHTML = "";
}

extractPagesBtn.addEventListener("click", async function() {
  if (!selectedPdf) return;
  extractPagesBtn.disabled = true;
  pageGrid.innerHTML = "";
  pdfStatus.textContent = "Rendering PDF pages...";

  try {
    var arrayBuffer = await selectedPdf.arrayBuffer();
    var pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    var mime = pdfImgFormat.value;
    var ext = mime === "image/png" ? "png" : "jpg";
    var baseName = selectedPdf.name.replace(/\.[^/.]+$/, "");

    for (var pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      pdfStatus.textContent = "Converting page " + pageNum + " of " + pdfDoc.numPages + "...";
      var page = await pdfDoc.getPage(pageNum);
      var viewport = page.getViewport({ scale: 1.5 });

      var canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      var ctx = canvas.getContext("2d");

      await page.render({ canvasContext: ctx, viewport: viewport }).promise;
      var imgUrl = canvas.toDataURL(mime, 0.92);

      var card = document.createElement("div");
      card.className = "page-item";

      var imgEl = document.createElement("img");
      imgEl.src = imgUrl;
      imgEl.alt = "Page " + pageNum;

      var linkWrap = document.createElement("div");
      var linkEl = document.createElement("a");
      linkEl.href = imgUrl;
      linkEl.download = baseName + "-page-" + pageNum + "." + ext;
      linkEl.textContent = "Download Page " + pageNum;

      linkWrap.appendChild(linkEl);
      card.appendChild(imgEl);
      card.appendChild(linkWrap);
      pageGrid.appendChild(card);
    }

    pdfStatus.textContent = "Done! Converted " + pdfDoc.numPages + " page(s). Click any page below to download.";
  } catch (err) {
    console.error(err);
    pdfStatus.textContent = "Could not read this PDF file.";
  } finally {
    extractPagesBtn.disabled = false;
  }
});


var tabMergePdf = document.getElementById("tabMergePdf");
var panelMergePdf = document.getElementById("panelMergePdf");

tabImgToPdf.addEventListener("click", function() {
  tabMergePdf.classList.remove("active");
  panelMergePdf.classList.remove("active");
});

tabPdfToImg.addEventListener("click", function() {
  tabMergePdf.classList.remove("active");
  panelMergePdf.classList.remove("active");
});

tabMergePdf.addEventListener("click", function() {
  tabImgToPdf.classList.remove("active");
  tabPdfToImg.classList.remove("active");
  panelImgToPdf.classList.remove("active");
  panelPdfToImg.classList.remove("active");
  tabMergePdf.classList.add("active");
  panelMergePdf.classList.add("active");
});

var mergeDropZone = document.getElementById("mergeDropZone");
var mergeInput = document.getElementById("mergeInput");
var mergeControls = document.getElementById("mergeControls");
var mergeCountText = document.getElementById("mergeCountText");
var mergeList = document.getElementById("mergeList");
var mergePdfBtn = document.getElementById("mergePdfBtn");
var mergeStatus = document.getElementById("mergeStatus");
var pdfFilesToMerge = [];
var mergePdfPreviewBox = document.getElementById("mergePdfPreviewBox");
var mergePdfPreviewFrame = document.getElementById("mergePdfPreviewFrame");
var downloadMergePdfBtn = document.getElementById("downloadMergePdfBtn");
var readyMergedPdfBlob = null;

downloadMergePdfBtn.addEventListener("click", function() {
  if (!readyMergedPdfBlob) return;
  var link = document.createElement("a");
  link.href = URL.createObjectURL(readyMergedPdfBlob);
  link.download = "AllFileConverter-Merged.pdf";
  link.click();
  URL.revokeObjectURL(link.href);
});


mergeDropZone.addEventListener("click", function() { mergeInput.click(); });
mergeDropZone.addEventListener("dragover", function(e) { e.preventDefault(); mergeDropZone.classList.add("dragover"); });
mergeDropZone.addEventListener("dragleave", function() { mergeDropZone.classList.remove("dragover"); });
mergeDropZone.addEventListener("drop", function(e) {
  e.preventDefault();
  mergeDropZone.classList.remove("dragover");
  handleMergeFiles(e.dataTransfer.files);
});
mergeInput.addEventListener("change", function(e) { handleMergeFiles(e.target.files); });

function handleMergeFiles(fileList) {
  pdfFilesToMerge = Array.from(fileList).filter(function(f) { return f.type === "application/pdf"; });
  if (pdfFilesToMerge.length < 2) {
    alert("Please select at least 2 PDF files to merge.");
    return;
  }
  mergeCountText.textContent = pdfFilesToMerge.length + " PDF files selected";
  mergeList.innerHTML = pdfFilesToMerge.map(function(f, idx) {
    return "<div>" + (idx + 1) + ". " + f.name + "</div>";
  }).join("");
  mergeControls.style.display = "flex";
  mergeStatus.textContent = "";
  mergePdfPreviewBox.style.display = "none";
  downloadMergePdfBtn.style.display = "none";
  readyMergedPdfBlob = null;

}

mergePdfBtn.addEventListener("click", async function() {
  if (pdfFilesToMerge.length < 2) return;
  mergePdfBtn.disabled = true;
  mergeStatus.textContent = "Merging your PDFs...";

  try {
    var PDFDocument = PDFLib.PDFDocument;
    var mergedPdf = await PDFDocument.create();

    for (var i = 0; i < pdfFilesToMerge.length; i++) {
      mergeStatus.textContent = "Adding PDF " + (i + 1) + " of " + pdfFilesToMerge.length + "...";
      var bytes = await pdfFilesToMerge[i].arrayBuffer();
      var donorPdf = await PDFDocument.load(bytes);
      var copiedPages = await mergedPdf.copyPages(donorPdf, donorPdf.getPageIndices());
      copiedPages.forEach(function(page) { mergedPdf.addPage(page); });
    }

    var mergedBytes = await mergedPdf.save();
   readyMergedPdfBlob = new Blob([mergedBytes], { type: "application/pdf" });
mergePdfPreviewFrame.src = URL.createObjectURL(readyMergedPdfBlob);
mergePdfPreviewBox.style.display = "block";
downloadMergePdfBtn.textContent = "Download AllFileConverter-Merged.pdf";
downloadMergePdfBtn.style.display = "block";
mergeStatus.textContent = "Done! Preview your merged PDF below or click Download.";

  } catch (err) {
    console.error(err);
    mergeStatus.textContent = "Could not merge these PDFs. Make sure none are password-protected.";
  } finally {
    mergePdfBtn.disabled = false;
  }
});

