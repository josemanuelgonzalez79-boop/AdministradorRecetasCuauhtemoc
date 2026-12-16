package com.icap.services;

import org.springframework.stereotype.Service;
import com.icap.dto.PrintZplRequest;

import javax.print.*;
import javax.print.attribute.HashPrintRequestAttributeSet;
import java.io.OutputStream;
import java.net.Socket;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;

@Service
public class PrinterService {

  private static final Charset ZPL_CHARSET = StandardCharsets.US_ASCII;

  public void print(PrintZplRequest req) throws Exception {
    System.out.println("=== NUEVO PrinterService v2 EN ESTA MAQUINA ===");
    int copies = (req.getCopies() == null || req.getCopies() < 1) ? 1 : req.getCopies();

    String zpl = normalizeForZebra(req.getZpl());

    for (int i = 0; i < copies; i++) {
      if (req.getPrinterIp() != null && !req.getPrinterIp().isBlank()) {
        printRaw9100(req.getPrinterIp(), 9100, zpl);
      } else if (req.getPrinterName() != null && !req.getPrinterName().isBlank()) {
        printToWindowsSpool(req.getPrinterName(), zpl);
      } else {
        throw new IllegalArgumentException("Especifique printerIp o printerName");
      }
    }
  }

  private String normalizeForZebra(String zpl) {
    if (zpl == null || zpl.isBlank()) {
      throw new IllegalArgumentException("ZPL vacío");
    }
    return zpl.replace("\r\n", "\n").replace("\n", "\r\n");
  }

  private void printRaw9100(String ip, int port, String zpl) throws Exception {
    try (Socket s = new Socket()) {
      s.connect(new java.net.InetSocketAddress(ip, port), 4000);
      s.setSoTimeout(4000);
      try (OutputStream os = s.getOutputStream()) {
        os.write(zpl.getBytes(ZPL_CHARSET));
        os.flush();
      }
    }
  }

  private void printToWindowsSpool(String printerName, String zpl) throws Exception {
    DocFlavor flavor = DocFlavor.BYTE_ARRAY.AUTOSENSE;

    System.out.println("[PrinterService] Buscando impresora por nombre: " + printerName);
    PrintService target = findPrinter(printerName, flavor);
    if (target == null) {
      System.out.println("[PrinterService] No se encontró la impresora: " + printerName);
      listAllPrinters();
      throw new IllegalStateException("No se encontró la impresora: " + printerName);
    }

    System.out.println("[PrinterService] Usando impresora: " + target.getName());

    DocPrintJob job = target.createPrintJob();
    byte[] bytes = zpl.getBytes(ZPL_CHARSET);
    Doc doc = new SimpleDoc(bytes, flavor, null);

    job.print(doc, new HashPrintRequestAttributeSet());
  }

  private PrintService findPrinter(String printerName, DocFlavor flavor) {
    String needle = printerName.trim().toLowerCase();

    PrintService[] services = PrintServiceLookup.lookupPrintServices(flavor, null);
    System.out.println("[PrinterService] Impresoras encontradas (con flavor):");
    for (PrintService ps : services) {
      System.out.println("  - " + ps.getName());
      String n = ps.getName();
      if (n != null) {
        String nl = n.toLowerCase();
        if (nl.equals(needle) || nl.contains(needle)) return ps;
      }
    }

    services = PrintServiceLookup.lookupPrintServices(null, null);
    System.out.println("[PrinterService] Impresoras encontradas (sin flavor):");
    for (PrintService ps : services) {
      System.out.println("  - " + ps.getName());
      String n = ps.getName();
      if (n != null) {
        String nl = n.toLowerCase();
        if (nl.equals(needle) || nl.contains(needle)) return ps;
      }
    }
    return null;
  }

  public void listAllPrinters() {
    PrintService[] services = PrintServiceLookup.lookupPrintServices(null, null);
    System.out.println("=========== IMPRESORAS DISPONIBLES EN ESTE EQUIPO ===========");
    if (services == null || services.length == 0) {
      System.out.println("No se encontró ninguna impresora instalada.");
      return;
    }
    for (PrintService ps : services) {
      System.out.println(" * " + ps.getName());
    }
    System.out.println("==============================================================");
  }
}