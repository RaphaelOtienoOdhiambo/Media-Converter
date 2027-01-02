var docxDropZone = document.getElementById("docxDropZone");
var docxInput = document.getElementById("docxInput");
var docxControls = document.getElementById("docxControls");
var docxFileName = document.getElementById("docxFileName");
var convertDocxBtn = document.getElementById("convertDocxBtn");
var docxStatus = document.getElementById("docxStatus");
var docxPdfPreviewBox = document.getElementById("docxPdfPreviewBox");
var docxPdfPreviewFrame = document.getElementById("docxPdfPreviewFrame");
var downloadDocxPdfBtn = document.getElementById("downloadDocxPdfBtn");
var renderArea = document.getElementById("docxRenderArea");

var selectedDocx = null;
var readyDocxPdfBlob = null;
var readyDocxPdfName = "AllFileConverter-Document.pdf";

downloadDocxPdfBtn.addEventListener("click", function() {
  if (!readyDocxPdfBlob) return;
  var link = document.createElement("a");
  link.href = URL.createObjectURL(readyDocxPdfBlob);
  link.download = readyDocxPdfName;
  link.click();
  URL.revokeObjectURL(link.href);
});

docxDropZone.addEventListener("click", function() { docxInput.click(); });
docxDropZone.addEventListener("dragover", function(e) { e.preventDefault(); docxDropZone.classList.add("dragover"); });
docxDropZone.addEventListener("dragleave", function() { docxDropZone.classList.remove("dragover"); });
docxDropZone.addEventListener("drop", function(e) {
  e.preventDefault();
  docxDropZone.classList.remove("dragover");
  if (e.dataTransfer.files.length) handleDocxFile(e.dataTransfer.files[0]);
});
docxInput.addEventListener("change", function(e) {
  if (e.target.files.length) handleDocxFile(e.target.files[0]);
});

function handleDocxFile(file) {
  if (!file.name.toLowerCase().endsWith(".docx")) {
    alert("Please select a valid Word (.docx) file.");
    return;
  }
  selectedDocx = file;
  readyDocxPdfName = file.name.replace(/\.[^/.]+$/, "") + ".pdf";
  docxFileName.textContent = file.name;
  docxControls.style.display = "flex";
  docxStatus.textContent = "";
  docxPdfPreviewBox.style.display = "none";
  downloadDocxPdfBtn.style.display = "none";
  readyDocxPdfBlob = null;
}

convertDocxBtn.addEventListener("click", async function() {
  if (!selectedDocx) return;
  convertDocxBtn.disabled = true;
  docxStatus.textContent = "Reading Word document...";

  try {
    var arrayBuffer = await selectedDocx.arrayBuffer();
    var result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
    renderArea.innerHTML = result.value || "<p>(Empty document)</p>";
    renderArea.style.display = "block";

    docxStatus.textContent = "Generating PDF pages...";
    var jsPDF = window.jspdf.jsPDF;
    var pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4" });

    await pdf.html(renderArea, {
      callback: function(doc) {
        renderArea.style.display = "none";
        readyDocxPdfBlob = doc.output("blob");
        docxPdfPreviewFrame.src = URL.createObjectURL(readyDocxPdfBlob);
        docxPdfPreviewBox.style.display = "block";
        downloadDocxPdfBtn.textContent = "Download " + readyDocxPdfName;
        downloadDocxPdfBtn.style.display = "block";
        docxStatus.textContent = "Done! Preview your PDF below or click Download.";
        convertDocxBtn.disabled = false;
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
    docxStatus.textContent = "Could not convert this Word file. Make sure it is a standard .docx file.";
    convertDocxBtn.disabled = false;
  }
});
