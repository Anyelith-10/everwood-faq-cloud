import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Database,
  Eye,
  FileQuestion,
  MessageSquare,
  Trash2,
  UploadCloud,
  XCircle
} from "lucide-react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp
} from "firebase/firestore";
import { db } from "./firebase/firebaseConfig";
import "./index.css";

type UploadStatus =
  | "idle"
  | "success"
  | "error"
  | "no-file"
  | "invalid"
  | "uploading";

interface FAQ {
  pregunta: string;
  respuesta: string;
}

interface HistorialItem {
  id: string;
  nombre: string;
  fechaCarga?: {
    seconds: number;
  };
  tipo: string;
  tamanoTexto: string;
  estado: string;
  observaciones?: string;
  faqsGeneradas?: FAQ[];
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("idle");
  const [statusMessage, setStatusMessage] = useState(
    "Selecciona un archivo CSV, JSON o TXT para comenzar el procesamiento."
  );
  const [historial, setHistorial] = useState<HistorialItem[]>([]);
  const [faqsGeneradas, setFaqsGeneradas] = useState<FAQ[]>([]);

  const [archivoSeleccionadoDetalle, setArchivoSeleccionadoDetalle] =
  useState<HistorialItem | null>(null);

  const allowedExtensions = ["csv", "json", "txt"];

  useEffect(() => {
    const q = query(
      collection(db, "conversaciones"),
      orderBy("fechaCarga", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((documento) => ({
        id: documento.id,
        ...documento.data()
      })) as HistorialItem[];

      setHistorial(data);

      if (data.length > 0 && data[0].faqsGeneradas) {
        setFaqsGeneradas(data[0].faqsGeneradas);
      }
    });

    return () => unsubscribe();
  }, []);

  const generarFAQsDesdeTexto = (texto: string): FAQ[] => {
    const textoLower = texto.toLowerCase();
    const faqs: FAQ[] = [];

    if (
      textoLower.includes("precio") ||
      textoLower.includes("costo") ||
      textoLower.includes("valor") ||
      textoLower.includes("tarifa")
    ) {
      faqs.push({
        pregunta: "¿Dónde puedo consultar el precio del servicio?",
        respuesta:
          "En las conversaciones se encontraron consultas relacionadas con precios, costos o tarifas. Se recomienda responder con la información vigente del servicio o derivar al área comercial."
      });
    }

    if (
      textoLower.includes("pedido") ||
      textoLower.includes("orden") ||
      textoLower.includes("compra") ||
      textoLower.includes("envío")
    ) {
      faqs.push({
        pregunta: "¿Cómo puedo consultar el estado de mi pedido?",
        respuesta:
          "Las conversaciones mencionan pedidos, órdenes, compras o envíos. El usuario debe proporcionar su número de pedido para consultar el estado correspondiente."
      });
    }

    if (
      textoLower.includes("contraseña") ||
      textoLower.includes("password") ||
      textoLower.includes("acceso") ||
      textoLower.includes("login") ||
      textoLower.includes("cuenta")
    ) {
      faqs.push({
        pregunta: "¿Qué debo hacer si tengo problemas de acceso?",
        respuesta:
          "Se detectaron consultas sobre acceso, cuenta, login o contraseña. Se recomienda verificar las credenciales o iniciar un proceso de recuperación de contraseña."
      });
    }

    if (
      textoLower.includes("soporte") ||
      textoLower.includes("ayuda") ||
      textoLower.includes("problema") ||
      textoLower.includes("error") ||
      textoLower.includes("falla")
    ) {
      faqs.push({
        pregunta: "¿Cómo puedo recibir soporte técnico?",
        respuesta:
          "Las conversaciones contienen solicitudes de ayuda, soporte o reportes de errores. Se recomienda registrar el caso con una descripción clara del problema."
      });
    }

    if (
      textoLower.includes("devolución") ||
      textoLower.includes("devolucion") ||
      textoLower.includes("reembolso") ||
      textoLower.includes("cancelar") ||
      textoLower.includes("cancelación")
    ) {
      faqs.push({
        pregunta: "¿Cómo puedo solicitar una devolución o cancelación?",
        respuesta:
          "Se encontraron consultas sobre devoluciones, reembolsos o cancelaciones. Se debe revisar la política vigente y solicitar los datos necesarios del cliente."
      });
    }

    if (
      textoLower.includes("horario") ||
      textoLower.includes("atención") ||
      textoLower.includes("atencion") ||
      textoLower.includes("disponible")
    ) {
      faqs.push({
        pregunta: "¿Cuál es el horario de atención?",
        respuesta:
          "El archivo contiene preguntas relacionadas con horarios o disponibilidad. Se recomienda indicar los horarios oficiales de atención al cliente."
      });
    }

    if (faqs.length === 0) {
      faqs.push({
        pregunta: "¿Cuál es el tema principal de la conversación?",
        respuesta:
          "El sistema no encontró palabras clave específicas, pero guardó el contenido para análisis posterior en Firestore."
      });
    }

    return faqs;
  };

  const procesarArchivo = (file: File) => {
    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!extension || !allowedExtensions.includes(extension)) {
      setSelectedFile(null);
      setUploadStatus("invalid");
      setStatusMessage(
        "Formato no permitido. Solo se aceptan archivos CSV, JSON o TXT."
      );
      return;
    }

    if (file.size > 900 * 1024) {
      setSelectedFile(null);
      setUploadStatus("error");
      setStatusMessage(
        "El archivo supera el tamaño máximo permitido de 900 KB para guardarlo gratis en Firestore."
      );
      return;
    }

    setSelectedFile(file);
    setUploadStatus("idle");
    setStatusMessage(`Archivo seleccionado: ${file.name}`);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      setSelectedFile(null);
      setUploadStatus("no-file");
      setStatusMessage("No se seleccionó ningún archivo.");
      return;
    }

    procesarArchivo(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    const file = event.dataTransfer.files?.[0];

    if (!file) {
      setSelectedFile(null);
      setUploadStatus("no-file");
      setStatusMessage("No se seleccionó ningún archivo.");
      return;
    }

    procesarArchivo(file);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadStatus("no-file");
      setStatusMessage("Debes seleccionar un archivo antes de cargarlo.");
      return;
    }

    try {
      setUploadStatus("uploading");
      setStatusMessage("Leyendo archivo y guardando datos en Firestore...");

      const extension =
        selectedFile.name.split(".").pop()?.toUpperCase() || "DESCONOCIDO";

      if (selectedFile.size > 900 * 1024) {
        setUploadStatus("error");
        setStatusMessage(
          "El archivo supera el límite gratuito configurado de 900 KB para guardarlo directamente en Firestore."
        );
        return;
      }

      const contenidoTexto = await selectedFile.text();
      const faqs = generarFAQsDesdeTexto(contenidoTexto);

      await addDoc(collection(db, "conversaciones"), {
        nombre: selectedFile.name,
        fechaCarga: serverTimestamp(),
        tipo: extension,
        tamanoBytes: selectedFile.size,
        tamanoTexto: formatFileSize(selectedFile.size),
        estado: "Procesado",
        responsable: "Anyelith",
        contenidoTexto,
        faqsGeneradas: faqs,
        observaciones:
          "Archivo guardado directamente en Firestore y FAQs generadas automáticamente."
      });

      setFaqsGeneradas(faqs);
      setUploadStatus("success");
      setStatusMessage(
        "Archivo guardado correctamente en Firestore y FAQs generadas automáticamente."
      );

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.error(error);
      setUploadStatus("error");
      setStatusMessage(
        "Hubo un error al guardar el archivo en Firestore. Revisa las reglas o la configuración de Firebase."
      );
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (fechaCarga?: { seconds: number }) => {
    if (!fechaCarga?.seconds) return "Registrando...";
    return new Date(fechaCarga.seconds * 1000).toISOString().split("T")[0];
  };

  const getStatusTitle = () => {
    if (uploadStatus === "success") return "Carga exitosa";
    if (uploadStatus === "error") return "Error";
    if (uploadStatus === "invalid") return "Formato inválido";
    if (uploadStatus === "no-file") return "Archivo no seleccionado";
    if (uploadStatus === "uploading") return "Procesando";
    return "Sistema listo";
  };

  const getStatusIcon = () => {
    if (uploadStatus === "success") return <CheckCircle2 size={18} />;

    if (uploadStatus === "error" || uploadStatus === "invalid") {
      return <XCircle size={18} />;
    }

    return <AlertCircle size={18} />;
  };

  const totalFaqs = historial.reduce((total, item) => {
    return total + (item.faqsGeneradas?.length || 0);
  }, 0);

  const handleVerFaqs = (item: HistorialItem) => {
    setArchivoSeleccionadoDetalle(item);
    setFaqsGeneradas(item.faqsGeneradas || []);
    setUploadStatus("success");
    setStatusMessage(`Mostrando detalles del archivo: ${item.nombre}`);
  };

  const cerrarDetalleArchivo = () => {
    setArchivoSeleccionadoDetalle(null);
    setUploadStatus("idle");
    setStatusMessage(
      "Selecciona un archivo CSV, JSON o TXT para comenzar el procesamiento."
    );
  };
  const handleEliminarRegistro = async (id: string, nombre: string) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar el registro "${nombre}"?`
    );

    if (!confirmar) return;

    try {
      await deleteDoc(doc(db, "conversaciones", id));

      setUploadStatus("success");
      setStatusMessage(`Registro eliminado correctamente: ${nombre}`);

      setFaqsGeneradas([]);
    } catch (error) {
      console.error(error);
      setUploadStatus("error");
      setStatusMessage(
        "No se pudo eliminar el registro. Revisa la conexión o las reglas de Firestore."
      );
    }
  };

return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          <Cloud size={24} />
          <strong>Everwood FAQ Cloud</strong>
        </div>

        <nav>
          <a href="#inicio">Inicio</a>
          <a href="#historial">Historial</a>
          <a href="#faqs">FAQs</a>
        </nav>
      </header>

      <main>
        <section id="inicio" className="hero">
          <h1>Plataforma cloud para gestión de conversaciones</h1>
          <p>
            Sistema inteligente que permite cargar archivos CSV, JSON y TXT con
            conversaciones históricas para generar automáticamente FAQs y
            análisis de datos.
          </p>
        </section>

        <section className="stats">
          <article className="stat-card">
            <Database />
            <div>
              <span>Total archivos cargados</span>
              <strong>{historial.length}</strong>
            </div>
          </article>

          <article className="stat-card">
            <MessageSquare />
            <div>
              <span>Conversaciones procesadas</span>
              <strong>{historial.length}</strong>
            </div>
          </article>

          <article className="stat-card">
            <FileQuestion />
            <div>
              <span>FAQs generadas</span>
              <strong>{totalFaqs}</strong>
            </div>
          </article>
        </section>

        <section className="grid">
          <section className="card">
            <h2>Cargar archivo</h2>
            <p>Sube tus archivos de conversaciones para procesarlos</p>

            <div
              className="upload-box"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
            >
              <UploadCloud size={48} />
              <p>Arrastra y suelta tu archivo aquí</p>
              <span>o</span>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
              >
                Seleccionar archivo
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json,.txt"
                hidden
                onChange={handleFileChange}
              />

              <small>Sube archivos CSV, JSON o TXT</small>

              {selectedFile && (
                <div className="selected-file">
                  Archivo seleccionado: <strong>{selectedFile.name}</strong>
                </div>
              )}
            </div>

            <button
              className="upload-button"
              type="button"
              onClick={handleUpload}
              disabled={uploadStatus === "uploading"}
            >
              {uploadStatus === "uploading"
                ? "Cargando..."
                : "Cargar archivo"}
            </button>
          </section>

          <section className="card">
            <h2>Estado del sistema</h2>
            <p>Mensajes y notificaciones</p>

            <div className={`alert ${uploadStatus}`}>
              {getStatusIcon()}
              <div>
                <strong>{getStatusTitle()}</strong>
                <p>{statusMessage}</p>
              </div>
            </div>

            {archivoSeleccionadoDetalle && (
              <div className="file-detail-card">
                <div className="file-detail-title">
                  <Eye size={16} />
                  <strong>Detalles del archivo</strong>
                </div>

                <div className="file-detail-content">
                  <p>
                    <strong>Nombre:</strong> {archivoSeleccionadoDetalle.nombre}
                  </p>

                  <p>
                    <strong>Tipo:</strong> {archivoSeleccionadoDetalle.tipo}
                  </p>

                  <p>
                    <strong>Tamaño:</strong> {archivoSeleccionadoDetalle.tamanoTexto}
                  </p>

                  <p>
                    <strong>Fecha:</strong>{" "}
                    {formatDate(archivoSeleccionadoDetalle.fechaCarga)}
                  </p>

                  <p>
                    <strong>Estado:</strong> {archivoSeleccionadoDetalle.estado}
                  </p>

                  {archivoSeleccionadoDetalle.observaciones && (
                    <p>
                      <strong>Observaciones:</strong>{" "}
                      {archivoSeleccionadoDetalle.observaciones}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  className="close-detail-button"
                  onClick={cerrarDetalleArchivo}
                >
                  Cerrar
                </button>
              </div>
             )}
          </section>

        </section>

        <section id="historial" className="card full-width">
          <h2>Historial de archivos</h2>
          <p>Registro de archivos procesados recientemente</p>

          <table>
            <thead>
              <tr>
                <th>Nombre archivo</th>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Tamaño</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {historial.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">
                    Todavía no hay archivos registrados.
                  </td>
                </tr>
              ) : (
                historial.map((item) => (
                  <tr key={item.id}>
                    <td>{item.nombre}</td>
                    <td>{formatDate(item.fechaCarga)}</td>
                    <td>
                      <span className="badge-light">{item.tipo}</span>
                    </td>
                    <td>{item.tamanoTexto}</td>
                    <td>
                      <span className="badge-success">{item.estado}</span>
                    </td>
                    <td className="actions">
                      <button
                        type="button"
                        title="Ver detalles"
                        onClick={() => handleVerFaqs(item)}
                      >
                        <Eye size={16} />
                      </button>

                      <button
                        type="button"
                        title="Eliminar registro"
                        onClick={() => handleEliminarRegistro(item.id, item.nombre)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <section id="faqs" className="card full-width faq-section">
          <h2>FAQs Generadas</h2>
          <p>Preguntas frecuentes extraídas automáticamente de las conversaciones</p>

          {faqsGeneradas.length === 0 ? (
            <div className="empty-faqs">
              Todavía no hay FAQs generadas. Carga un archivo CSV, JSON o TXT
              para extraer preguntas frecuentes automáticamente.
            </div>
          ) : (
            faqsGeneradas.map((faq, index) => (
              <div className="faq-item" key={index}>
                <strong>{faq.pregunta}</strong>
                <span>{faq.respuesta}</span>
              </div>
            ))
          )}
        </section>
      </main>

      <footer>Proyecto Integrador Everwood</footer>
    </div>
  );
}