pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

var mode = document.body.getAttribute("data-default-mode") || "docx-to-pdf";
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
var structuredPages = [];

function resetAll() {
  selectedFile = null;
  readyPdfBlob = null;
  structuredPages = [];
  fileInput.value = "";
  controls.style.display = "none";
  statusText.textContent = "";
  pdfPreviewBox.style.display = "none";
  textPreviewBox.style.display = "none";
  downloadBtn.style.display = "none";
  extractedTextArea.value = "";
}

function applyModeUI() {
  if (mode === "pdf-to-docx") {
    fromBadge.textContent = "PDF (.pdf)";
    toBadge.textContent = "Word (.docx)";
    pageTitleH1.textContent = "Free PDF to Word Converter";
    pageSubtitleP.textContent = "Convert PDF documents into formatted Microsoft Word (.docx) files in your browser. 100% private.";
    dropTitle.textContent = "Click to choose a PDF (.pdf) file";
    dropSub.textContent = "Preserves headings, bold/italic styles, paragraphs, and page visuals";
    fileInput.accept = "application/pdf,.pdf";
    convertBtn.textContent = "Convert PDF to Word";
  } else {
    fromBadge.textContent = "Word (.docx)";
    toBadge.textContent = "PDF (.pdf)";
    pageTitleH1.textContent = "Free Word to PDF Converter";
    pageSubtitleP.textContent = "Convert Microsoft Word (.docx) documents into clean PDF files in your browser. 100% private.";
    dropTitle.textContent = "Click to choose a Word (.docx) file";
    dropSub.textContent = "Converts .docx essays, letters, and reports into PDF with zero uploads";
    fileInput.accept = ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    convertBtn.textContent = "Convert Word to PDF";
  }
}

applyModeUI();

flipBtn.addEventListener("click", function() {
  resetAll();
  mode = (mode === "docx-to-pdf") ? "pdf-to-docx" : "docx-to-pdf";
  applyModeUI();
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
  structuredPages = [];
}

function dataUrlToUint8Array(dataUrl) {
  var base64 = dataUrl.split(",")[1];
  var binary = atob(base64);
  var bytes = new Uint8Array(binary.length);
  for (var i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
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
    statusText.textContent = "Analyzing PDF fonts, formatting, and visuals...";
    try {
      var pdfBytes = await selectedFile.arrayBuffer();
      var pdfDoc = await pdfjsLib.getDocument({ data: pdfBytes }).promise;
      structuredPages = [];
      var previewStrings = [];

      for (var pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        statusText.textContent = "Extracting formatting from page " + pageNum + " of " + pdfDoc.numPages + "...";
        var page = await pdfDoc.getPage(pageNum);
        var textContent = await page.getTextContent();
        var styles = textContent.styles || {};

        // Check if page has embedded raster images via operator list
        var opList = await page.getOperatorList();
        var imageNames = new Array();
        for (var k = 0; k < opList.fnArray.length; k++) {
          if (opList.fnArray.at(k) === pdfjsLib.OPS.paintImageXObject) {
            var imgId = opList.argsArray.at(k).at(0);
            if (imgId && imageNames.indexOf(imgId) === -1) {
              imageNames.push(imgId);
            }
          }
        }


   
         // Group text runs into lines with X/Y coordinates and font metadata
        var rawLines = new Array();
        var currentRuns = new Array();
        var lastY = null;
        var lineFontSize = 11;

        textContent.items.forEach(function(item) {
          if (!item.str) return;
          var x = item.transform ? Math.round(item.transform.at(4)) : 0;
          var y = item.transform ? Math.round(item.transform.at(5)) : null;
          var fontHeight = item.transform ? Math.round(Math.abs(item.transform.at(3))) : 11;
          if (fontHeight < 8) fontHeight = 11;

          var styleObj = styles[item.fontName] || {};
          var fontFamilyRaw = (styleObj.fontFamily || item.fontName || "").toLowerCase();
          var isBold = fontFamilyRaw.indexOf("bold") !== -1 || fontFamilyRaw.indexOf("black") !== -1 || fontFamilyRaw.indexOf("heavy") !== -1;
          var isItalic = fontFamilyRaw.indexOf("italic") !== -1 || fontFamilyRaw.indexOf("oblique") !== -1;
          var isSerif = fontFamilyRaw.indexOf("times") !== -1 || fontFamilyRaw.indexOf("serif") !== -1 || fontFamilyRaw.indexOf("georgia") !== -1;

          if (lastY !== null && y !== null && Math.abs(y - lastY) > 5) {
            if (currentRuns.length) {
              rawLines.push({ runs: currentRuns, fontSize: lineFontSize, y: lastY });
            }
            currentRuns = new Array();
            lineFontSize = fontHeight;
          }

          if (fontHeight > lineFontSize) lineFontSize = fontHeight;
          currentRuns.push({
            text: item.str,
            x: x,
            width: item.width || (item.str.length * fontHeight * 0.5),
            bold: isBold,
            italic: isItalic,
            fontSize: fontHeight,
            font: isSerif ? "Times New Roman" : "Calibri"
          });
          lastY = y;
        });

        if (currentRuns.length) {
          rawLines.push({ runs: currentRuns, fontSize: lineFontSize, y: lastY });
        }

        // Split each line into columns whenever there is a wide horizontal gap (> 28px)
        var lines = rawLines.map(function(line) {
          var sorted = line.runs.slice().sort(function(a, b) { return a.x - b.x; });
          var cells = new Array();
          var activeCell = new Array(sorted.at(0));

          for (var c = 1; c < sorted.length; c++) {
            var prev = sorted.at(c - 1);
            var curr = sorted.at(c);
            var gap = curr.x - (prev.x + prev.width);
            if (gap > 28) {
              cells.push(activeCell);
              activeCell = new Array(curr);
            } else {
              activeCell.push(curr);
            }
          }
          cells.push(activeCell);
          return { runs: sorted, cells: cells, fontSize: line.fontSize, y: line.y };
        });

        // Group consecutive multi-column rows into tables and normal lines into paragraphs
        var blocks = new Array();
        var activePara = null;
        var activeTableRows = new Array();

        function flushPara() {
          if (activePara) {
            blocks.push({ type: "paragraph", data: activePara });
            activePara = null;
          }
        }

        function flushTable() {
          if (activeTableRows.length >= 2) {
            blocks.push({ type: "table", rows: activeTableRows });
          } else if (activeTableRows.length === 1) {
            var singleRowRuns = new Array();
            activeTableRows.at(0).forEach(function(cellRuns, idx) {
              if (idx > 0) singleRowRuns.push({ text: "   ", bold: false, italic: false, fontSize: 11, font: "Calibri" });
              singleRowRuns = singleRowRuns.concat(cellRuns);
            });
            blocks.push({ type: "paragraph", data: { runs: singleRowRuns, fontSize: singleRowRuns.at(0).fontSize, isHeading: false } });
          }
          activeTableRows = new Array();
        }

        lines.forEach(function(line, idx) {
          var plainLine = line.runs.map(function(r) { return r.text; }).join(" ").replace(/\s+/g, " ").trim();
          if (!plainLine) return;

          if (line.cells.length >= 2) {
            flushPara();
            activeTableRows.push(line.cells);
            return;
          }

          flushTable();
          var isHeading = line.fontSize >= 14;
          var prevLine = idx > 0 ? lines.at(idx - 1) : null;
          var verticalGap = (prevLine && prevLine.y !== null && line.y !== null) ? Math.abs(prevLine.y - line.y) : 0;
          var startsNewPara = !activePara || isHeading || (prevLine && (prevLine.fontSize >= 14 || prevLine.cells.length >= 2)) || verticalGap > (line.fontSize * 1.65);

          if (startsNewPara) {
            flushPara();
            activePara = {
              runs: line.runs.slice(),
              fontSize: line.fontSize,
              isHeading: isHeading
            };
          } else {
            activePara.runs.push({ text: " ", bold: false, italic: false, fontSize: line.fontSize, font: line.runs.at(0).font });
            activePara.runs = activePara.runs.concat(line.runs);
          }
        });
        flushPara();
        flushTable();


               // Extract individual embedded images without turning text into an image
        var extractedImages = new Array();
        for (var m = 0; m < imageNames.length; m++) {
          try {
            var imgObj = await new Promise(function(resolve) {
              page.objs.get(imageNames.at(m), function(obj) { resolve(obj); });
            });
            if (imgObj && imgObj.width && imgObj.height && (imgObj.bitmap || imgObj.data)) {
              if (imgObj.width < 30 || imgObj.height < 30) continue;

              var imgCanvas = document.createElement("canvas");
              imgCanvas.width = imgObj.width;
              imgCanvas.height = imgObj.height;
              var imgCtx = imgCanvas.getContext("2d");

              if (imgObj.bitmap) {
                imgCtx.drawImage(imgObj.bitmap, 0, 0);
              } else if (imgObj.data) {
                var imgData = imgCtx.createImageData(imgObj.width, imgObj.height);
                if (imgObj.data.length === imgObj.width * imgObj.height * 4) {
                  imgData.data.set(imgObj.data);
                } else if (imgObj.data.length === imgObj.width * imgObj.height * 3) {
                  var src = imgObj.data;
                  var dst = imgData.data;
                  for (var p = 0, q = 0; p < src.length; p += 3, q += 4) {
                    dst.set(src.subarray(p, p + 3), q);
                    dst.fill(255, q + 3, q + 4);
                  }
                }
                imgCtx.putImageData(imgData, 0, 0);
              }

              var maxImgW = 500;
              var ratio = imgObj.width > maxImgW ? (maxImgW / imgObj.width) : 1;
              extractedImages.push({
                bytes: dataUrlToUint8Array(imgCanvas.toDataURL("image/png")),
                width: Math.round(imgObj.width * ratio),
                height: Math.round(imgObj.height * ratio)
              });
            }
          } catch (imgErr) {
            console.warn("Skipped unreadable image object:", imgErr);
          }
        }

     structuredPages.push({
       blocks: blocks,
       images: extractedImages
     });

     var pagePreviewText = blocks.map(function(b) {
       if (b.type === "table") {
         return b.rows.map(function(row) {
           return "| " + row.map(function(cell) {
             return cell.map(function(r) { return r.text; }).join("").trim();
           }).join(" | ") + " |";
         }).join("\n");
       }
       return b.data.runs.map(function(r) { return r.text; }).join("").replace(/\s+/g, " ").trim();
     }).join("\n\n");

        if (extractedImages.length > 0 && !pagePreviewText) {
          pagePreviewText = "[" + extractedImages.length + " extracted image(s) will be embedded in Word]";
        } else if (extractedImages.length > 0) {
          pagePreviewText += "\n[+ " + extractedImages.length + " extracted image(s) included]";
        }
        previewStrings.push(pagePreviewText);
      }

      extractedTextArea.value = previewStrings.join("\n\n--- Page Break ---\n\n").trim();
      textPreviewBox.style.display = "block";
      downloadBtn.textContent = "Download " + readyDownloadName;
      downloadBtn.style.display = "block";
      statusText.textContent = "Done! Formatted Word preview ready below—click Download.";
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
    if (!structuredPages.length) return;
    var docChildren = new Array();

    structuredPages.forEach(function(pageData, pIdx) {
      if (pIdx > 0) {
        docChildren.push(new docx.Paragraph({ children: new Array(new docx.PageBreak()) }));
      }

         pageData.blocks.forEach(function(block) {
     if (block.type === "table") {
       var maxCols = 0;
       block.rows.forEach(function(r) { if (r.length > maxCols) maxCols = r.length; });

       var tableRows = block.rows.map(function(rowCells, rIdx) {
         var cells = new Array();
         for (var cIdx = 0; cIdx < maxCols; cIdx++) {
           var cellRunsData = cIdx < rowCells.length ? rowCells.at(cIdx) : new Array({ text: "", bold: false, italic: false, fontSize: 11, font: "Calibri" });
           var cellRuns = cellRunsData.map(function(r) {
             return new docx.TextRun({
               text: r.text,
               bold: r.bold || rIdx === 0,
               italics: r.italic,
               font: r.font,
               size: Math.max(18, r.fontSize * 2)
             });
           });
           cells.push(new docx.TableCell({
             children: new Array(new docx.Paragraph({ children: cellRuns }))
           }));
         }
         return new docx.TableRow({ children: cells });
       });

       docChildren.push(new docx.Table({
         width: { size: 100, type: docx.WidthType.PERCENTAGE },
         rows: tableRows
       }));
       docChildren.push(new docx.Paragraph({ text: "" }));
     } else {
       var p = block.data;
       var textRuns = p.runs.map(function(r) {
         return new docx.TextRun({
           text: r.text,
           bold: r.bold || p.isHeading,
           italics: r.italic,
           font: r.font,
           size: Math.max(18, p.fontSize * 2)
         });
       });

       docChildren.push(new docx.Paragraph({
         heading: p.fontSize >= 18 ? docx.HeadingLevel.HEADING_1 : (p.fontSize >= 14 ? docx.HeadingLevel.HEADING_2 : undefined),
         children: textRuns,
         spacing: { after: p.isHeading ? 200 : 140, line: 276 }
       }));
     }
   });


        docChildren.push(new docx.Paragraph({
          heading: p.fontSize >= 18 ? docx.HeadingLevel.HEADING_1 : (p.fontSize >= 14 ? docx.HeadingLevel.HEADING_2 : undefined),
          children: textRuns,
          spacing: { after: p.isHeading ? 200 : 140, line: 276 }
        }));
      });

      if (pageData.images && pageData.images.length > 0) {
        pageData.images.forEach(function(imgItem) {
          docChildren.push(new docx.Paragraph({
            children: new Array(
              new docx.ImageRun({
                data: imgItem.bytes,
                transformation: { width: imgItem.width, height: imgItem.height }
              })
            ),
            spacing: { before: 140, after: 140 }
          }));
        });
      }
    });

    var doc = new docx.Document({
      sections: new Array({ properties: {}, children: docChildren })
    });

    var blob = await docx.Packer.toBlob(doc);
    var link2 = document.createElement("a");
    link2.href = URL.createObjectURL(blob);
    link2.download = readyDownloadName;
    link2.click();
    URL.revokeObjectURL(link2.href);
  }
});
