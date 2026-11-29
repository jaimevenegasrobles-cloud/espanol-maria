// Motor de conversación con Claude (PREPARADO, TODAVÍA NO ACTIVO).
//
// Importante sobre seguridad: la app NUNCA debe tener la clave de la API.
// Una PWA es código público que cualquiera puede leer desde el navegador.
// Por eso este motor no llama a Claude directamente: llama a un servidor
// propio ("endpoint") que guarda la clave en secreto y habla con Claude.
//
// Contrato que debe cumplir ese servidor:
//   POST {endpoint}
//   cuerpo:    { unidad: { id, titulo, contexto, objetivo }, historial: [{ rol: 'app'|'maria', texto }] }
//   respuesta: { texto: string, correccion?: { corregido, explicacion }, terminado?: boolean }
//
// Si el servidor falla, se usa el motor de guiones como respaldo.

export class MotorClaude {
  constructor({ endpoint, respaldo }) {
    this.endpoint = endpoint;
    this.respaldo = respaldo;
    this.historial = [];
    this.usandoRespaldo = false;
  }

  async iniciar(unidad) {
    this.unidad = unidad;
    this.historial = [];
    await this.respaldo.iniciar(unidad);
    const primera = unidad.conversacion.pasos[0].bot;
    this.historial.push({ rol: 'app', texto: primera });
    return { texto: primera, terminado: false };
  }

  async responder(textoMaria) {
    if (this.usandoRespaldo) return this.respaldo.responder(textoMaria);
    this.historial.push({ rol: 'maria', texto: textoMaria });
    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unidad: {
            id: this.unidad.id,
            titulo: this.unidad.titulo,
            contexto: this.unidad.conversacion.contexto,
            objetivo: this.unidad.objetivo,
          },
          historial: this.historial,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      this.historial.push({ rol: 'app', texto: data.texto });
      return { texto: data.texto, correccion: data.correccion || null, terminado: !!data.terminado, avanzo: true };
    } catch (e) {
      console.warn('Motor Claude no disponible, uso el de guiones:', e);
      this.usandoRespaldo = true;
      return this.respaldo.responder(textoMaria);
    }
  }
}
