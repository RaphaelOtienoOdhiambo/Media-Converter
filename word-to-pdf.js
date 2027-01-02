pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";


var mode = "docx-to-pdf"; // or "pdf-to-docx"
var flipBtn = document.getElementById("flipDirectionBtn");
var fromBadge = document.getElementById("fromBadge");
var toBadge = document.getElementById("toBadge");
var pageTitleH1 = document.getElementById("pageTitleH1");
var pageSubtitleP = document.getElementById("pageSubtitleP");
var dropTitle = document.getElementById("dropTitle");
var dropSub = document.getElementById("dropSub");

var dropZone = document.getElementById("docxDropZone");
var fileInput = document.getElementById("docxInput");
var controls = document.getElementById("docxControls");
var fileNameDisplay = document.getElementById("docxFileName");
var convertBtn = document.getElementById("convertDocxBtn");
var statusText = document.getElementById("docxStatus");

var pdfPreviewBox = document.getElementById("docxPdfPreviewBox");
var pdfPreviewFrame = document.getElementById("docxPdfPreviewFrame");
var textPreviewBox = document.getElementById("textPreviewBox");
var extractedTextArea = document.getElementById("extractedTextArea");
var downloadBtn = document.getElementById("downloadDocxPdfBtn");
var renderArea = document.getElementById("docxRenderArea");

var selectedFile = null;
var readyPdfBlob = null;
var readyDownloadName = "AllFileConverter-Document.pdf";

function resetAll() {
  selectedFile = null;
  readyPdfBlob = null;
  fileInput.value = "";
  controls.style.display = "none";
  statusText.textContent = "";
  pdfPreviewBox.style.display = "none";
  textPreviewBox.style.display = "none";
  downloadBtn.style.display = "none";
  extractedTextArea.value = "";
}

flipBtn.addEventListener("click", function() {
  resetAll();
  if (mode === "docx-to-pdf") {
    mode = "pdf-to-docx";
    fromBadge.textContent = "PDF (.pdf)";
    toBadge.textContent = "Word (.docx)";
    pageTitleH1.textContent = "Free PDF to Word Converter";
    pageSubtitleP.textContent = "Convert PDF documents into editable Microsoft Word (.docx) files in your browser. 100% private.";
    dropTitle.textContent = "Click to choose a PDF (.pdf) file";
    dropSub.textContent = "Extracts text into an editable .docx Word document with zero uploads";
    fileInput.accept = "application/pdf,.pdf";
    convertBtn.textContent = "Convert PDF to Word";
  } else {
    mode = "docx-to-pdf";
    fromBadge.textContent = "Word (.docx)";
    toBadge.textContent = "PDF (.pdf)";
    pageTitleH1.textContent = "Free Word to PDF Converter";
    pageSubtitleP.textContent = "Convert Microsoft Word (.docx) documents into clean PDF files in your browser. 100% private.";
    dropTitle.textContent = "Click to choose a Word (.docx) file";
    dropSub.textContent = "Converts .docx essays, letters, and reports into PDF with zero uploads";
    fileInput.accept = ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    convertBtn.textContent = "Convert Word to PDF";
  }
});

dropZone.addEventListener("click", function() { fileInput.click(); });
dropZone.addEventListener("dragover", function(e) { e.preventDefault(); dropZone.classList.add("dragover"); });
dropZone.addEventListener("dragleave", function() { dropZone.classList.remove("dragover"); });
dropZone.addEventListener("drop", function(e) {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener("change", function(e) {
  if (e.target.files.length) handleFile(e.target.files[0]);
});

function handleFile(file) {
  var nameLower = file.name.toLowerCase();
  if (mode === "docx-to-pdf" && !nameLower.endsWith(".docx")) {
    alert("Please select a valid Word (.docx) file.");
    return;
  }
  if (mode === "pdf-to-docx" && !nameLower.endsWith(".pdf")) {
    alert("Please select a valid PDF (.pdf) file.");
    return;
  }

  selectedFile = file;
  var base = file.name.replace(/\.[^/.]+$/, "");
  readyDownloadName = base + (mode === "docx-to-pdf" ? ".pdf" : ".docx");

  fileNameDisplay.textContent = file.name;
  controls.style.display = "flex";
  statusText.textContent = "";
  pdfPreviewBox.style.display = "none";
  textPreviewBox.style.display = "none";
  downloadBtn.style.display = "none";
  readyPdfBlob = null;
}

convertBtn.addEventListener("click", async function() {
  if (!selectedFile) return;
  convertBtn.disabled = true;

  if (mode === "docx-to-pdf") {
    statusText.textContent = "Reading Word document...";
    try {
      var arrayBuffer = await selectedFile.arrayBuffer();
      var result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
      renderArea.innerHTML = result.value || "<p>(Empty document)</p>";
      renderArea.style.display = "block";

      statusText.textContent = "Generating PDF pages...";
      var jsPDF = window.jspdf.jsPDF;
      var pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4" });

      await pdf.html(renderArea, {
        callback: function(doc) {
          renderArea.style.display = "none";
          readyPdfBlob = doc.output("blob");
          pdfPreviewFrame.src = URL.createObjectURL(readyPdfBlob);
          pdfPreviewBox.style.display = "block";
          downloadBtn.textContent = "Download " + readyDownloadName;
          downloadBtn.style.display = "block";
          statusText.textContent = "Done! Preview your PDF below or click Download.";
          convertBtn.disabled = false;
        },
        x: 36,
        y: 36,
        width: 523,
        windowWidth: 680,
        autoPaging: "text"
      });
    } catch (err) {
      console.error(err);
      renderArea.style.display = "none";
      statusText.textContent = "Could not convert this Word file.";
      convertBtn.disabled = false;
    }
  } else {
    statusText.textContent = "Extracting text from PDF...";
    try {
      var pdfBytes = await selectedFile.arrayBuffer();
      var pdfDoc = await pdfjsLib.getDocument({ data: pdfBytes }).promise;
      var allPagesText = [];

      for (var pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        statusText.textContent = "Reading page " + pageNum + " of " + pdfDoc.numPages + "...";
        var page = await pdfDoc.getPage(pageNum);
        var textContent = await page.getTextContent();
        var lines = [];
        var currentLine = "";
        var lastY = null;

        textContent.items.forEach(function(item) {
          var y = item.transform ? Math.round(item.transform[5]) : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
            if (currentLine.trim()) lines.push(currentLine.trim());
            currentLine = item.str;
          } else {
            currentLine += (currentLine && item.str ? " " : "") + item.str;
          }
          lastY = y;
        });
        if (currentLine.trim()) lines.push(currentLine.trim());
        allPagesText.push(lines.join("\n"));
      }

      var fullText = allPagesText.join("\n\n--- Page Break ---\n\n").trim();
      if (!fullText) {
        statusText.textContent = "No selectable text found (this PDF may be a scanned image).";
        convertBtn.disabled = false;
        return;
      }

      extractedTextArea.value = fullText;
      textPreviewBox.style.display = "block";
      downloadBtn.textContent = "Download " + readyDownloadName;
      downloadBtn.style.display = "block";
      statusText.textContent = "Done! Review or edit the extracted text below, then click Download.";
    } catch (err) {
      console.error(err);
      statusText.textContent = "Could not read this PDF file.";
    } finally {
      convertBtn.disabled = false;
    }
  }
});

downloadBtn.addEventListener("click", async function() {
  if (mode === "docx-to-pdf") {
    if (!readyPdfBlob) return;
    var link = document.createElement("a");
    link.href = URL.createObjectURL(readyPdfBlob);
    link.download = readyDownloadName;
    link.click();
    URL.revokeObjectURL(link.href);
  } else {
    var textToSave = extractedTextArea.value;
    if (!textToSave) return;
    var paragraphs = textToSave.split("\n").map(function(line) {
      if (line.trim() === "--- Page Break ---") {
        return new docx.Paragraph({ children: [new docx.PageBreak()] });
      }
      return new docx.Paragraph({
        children: [new docx.TextRun({ text: line, font: "Calibri", size: 24 })],
        spacing: { after: 120 }
      });
    });
    var doc = new docx.Document({ sections: [{ properties: {}, children: paragraphs }] });
    var blob = await docx.Packer.toBlob(doc);
    var link2 = document.createElement("a");
    link2.href = URL.createObjectURL(blob);
    link2.download = readyDownloadName;
    link2.click();
    URL.revokeObjectURL(link2.href);
  }
});
