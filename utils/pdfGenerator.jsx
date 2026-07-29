import * as Print from "expo-print";
import { Alert } from "react-native";

export const generarReporteAsistencia = async (evento, clientes, contacto) => {
  const filasTabla = clientes
    .map(
      (c, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${c.nombre}</td>
        <td>${c.correo}</td>
        <td>${c.telefono}</td>
        <td style="color: #28a745; font-weight: bold;">${c.estado}</td>
      </tr>
    `,
    )
    .join("");

  const htmlTemplate = `
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 30px; color: #333; }
          .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 15px; margin-bottom: 25px; }
          .app-title { font-size: 28px; font-weight: bold; color: #111; text-transform: uppercase; margin: 0; }
          .report-title { font-size: 16px; color: #666; margin-top: 5px; margin-bottom: 0; }
          .event-box { background-color: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 30px; border-left: 4px solid #4CAF50; }
          .event-title { font-size: 20px; font-weight: bold; margin: 0 0 10px 0; color: #111; }
          .event-meta { font-size: 14px; margin: 5px 0; color: #555; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 13px; }
          th { background-color: #111; color: #fff; font-weight: bold; }
          tr:nth-child(even) { background-color: #f2f2f2; }
          .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #ddd; padding-top: 15px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="app-title">HarriFitness</h1>
          <p class="report-title">Reporte Oficial de Asistencia a Eventos</p>
        </div>
        
        <div class="event-box">
          <h2 class="event-title">${evento.titulo}</h2>
          <p class="event-meta"><strong>Fecha:</strong> ${evento.fechaText}</p>
          <p class="event-meta"><strong>Ubicación:</strong> ${evento.ubicacion}</p>
          <p class="event-meta"><strong>Organizador:</strong> ${contacto.correo} | ${contacto.telefono}</p>
          <p class="event-meta"><strong>Total Registrados:</strong> ${clientes.length} participantes</p>
        </div>

        <h3>Lista de Asistentes</h3>
        <table>
          <thead>
            <tr>
              <th style="width: 5%">N°</th>
              <th style="width: 25%">Nombre del Cliente</th>
              <th style="width: 30%">Correo Electrónico</th>
              <th style="width: 20%">Teléfono</th>
              <th style="width: 20%">Estado</th>
            </tr>
          </thead>
          <tbody>
            ${filasTabla}
          </tbody>
        </table>

        <div class="footer">
          Generado automáticamente por el módulo de entrenador de HarriFitness
        </div>
      </body>
    </html>
  `;

  try {
    // MAGIA PURA: Esto abre la vista nativa donde puedes ver el PDF de inmediato y darle a "Guardar como PDF"
    await Print.printAsync({ 
      html: htmlTemplate 
    });

  } catch (error) {
    console.error("Error mostrando el PDF:", error);
    Alert.alert("Error", "No se pudo mostrar el reporte en pantalla.");
  }
};