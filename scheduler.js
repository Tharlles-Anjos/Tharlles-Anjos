(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AgendaScheduler = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const SERVICES = [
    { id: 'consultoria', name: 'Consultoria estratégica', duration: 60, price: 250 },
    { id: 'avaliacao', name: 'Avaliação inicial', duration: 45, price: 150 },
    { id: 'retorno', name: 'Sessão de retorno', duration: 30, price: 90 },
    { id: 'premium', name: 'Pacote premium', duration: 90, price: 420 },
  ];

  const PROFESSIONALS = [
    { id: 'ana', name: 'Ana Souza', specialty: 'Consultora sênior' },
    { id: 'bruno', name: 'Bruno Lima', specialty: 'Especialista técnico' },
    { id: 'carla', name: 'Carla Mendes', specialty: 'Relacionamento' },
  ];

  const STATUS_LABELS = {
    pendente: 'Pendente',
    confirmado: 'Confirmado',
    concluido: 'Concluído',
    cancelado: 'Cancelado',
  };

  function getService(serviceId) {
    return SERVICES.find((service) => service.id === serviceId);
  }

  function getProfessional(professionalId) {
    return PROFESSIONALS.find((professional) => professional.id === professionalId);
  }

  function getAppointmentStart(appointment) {
    return new Date(`${appointment.date}T${appointment.time}:00`);
  }

  function getAppointmentEnd(appointment) {
    const service = getService(appointment.serviceId);
    const duration = service ? service.duration : Number(appointment.duration || 0);
    return new Date(getAppointmentStart(appointment).getTime() + duration * 60000);
  }

  function normalizeAppointment(input) {
    const service = getService(input.serviceId);
    if (!service) {
      throw new Error('Selecione um serviço válido.');
    }

    if (!getProfessional(input.professionalId)) {
      throw new Error('Selecione um profissional válido.');
    }

    return {
      id: input.id || `apt-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      clientName: input.clientName.trim(),
      clientPhone: input.clientPhone.trim(),
      clientEmail: input.clientEmail.trim(),
      serviceId: input.serviceId,
      professionalId: input.professionalId,
      date: input.date,
      time: input.time,
      status: input.status || 'pendente',
      notes: input.notes.trim(),
      createdAt: input.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      duration: service.duration,
      price: service.price,
    };
  }

  function validateAppointment(appointment, appointments) {
    const requiredFields = ['clientName', 'clientPhone', 'serviceId', 'professionalId', 'date', 'time'];
    const missingField = requiredFields.find((field) => !appointment[field]);

    if (missingField) {
      return { valid: false, message: 'Preencha todos os campos obrigatórios.' };
    }

    const start = getAppointmentStart(appointment);
    const end = getAppointmentEnd(appointment);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return { valid: false, message: 'Informe uma data e um horário válidos.' };
    }

    const hour = start.getHours() + start.getMinutes() / 60;
    const endHour = end.getHours() + end.getMinutes() / 60;
    if (hour < 8 || endHour > 18 || start.toDateString() !== end.toDateString()) {
      return { valid: false, message: 'O atendimento precisa acontecer entre 08:00 e 18:00.' };
    }

    const hasConflict = appointments.some((current) => {
      if (current.id === appointment.id || current.professionalId !== appointment.professionalId || current.status === 'cancelado') {
        return false;
      }

      const currentStart = getAppointmentStart(current);
      const currentEnd = getAppointmentEnd(current);
      return start < currentEnd && end > currentStart;
    });

    if (hasConflict) {
      return { valid: false, message: 'Este profissional já possui um agendamento nesse intervalo.' };
    }

    return { valid: true, message: 'Agendamento válido.' };
  }

  function sortAppointments(appointments) {
    return [...appointments].sort((a, b) => getAppointmentStart(a) - getAppointmentStart(b));
  }

  function filterAppointments(appointments, filters) {
    const query = (filters.query || '').trim().toLowerCase();
    const status = filters.status || 'todos';
    const professional = filters.professional || 'todos';

    return sortAppointments(appointments).filter((appointment) => {
      const service = getService(appointment.serviceId);
      const professionalData = getProfessional(appointment.professionalId);
      const searchable = [
        appointment.clientName,
        appointment.clientPhone,
        appointment.clientEmail,
        service && service.name,
        professionalData && professionalData.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return (
        (!query || searchable.includes(query)) &&
        (status === 'todos' || appointment.status === status) &&
        (professional === 'todos' || appointment.professionalId === professional)
      );
    });
  }

  function calculateMetrics(appointments, today = new Date()) {
    const todayKey = today.toISOString().slice(0, 10);
    const active = appointments.filter((appointment) => appointment.status !== 'cancelado');
    const billable = appointments.filter((appointment) => ['confirmado', 'pendente'].includes(appointment.status));
    const completed = appointments.filter((appointment) => appointment.status === 'concluido').length;
    const canceled = appointments.filter((appointment) => appointment.status === 'cancelado').length;
    const attendanceBase = completed + canceled;

    return {
      today: active.filter((appointment) => appointment.date === todayKey).length,
      confirmed: appointments.filter((appointment) => appointment.status === 'confirmado').length,
      revenue: billable.reduce((total, appointment) => total + Number(appointment.price || 0), 0),
      attendance: attendanceBase ? Math.round((completed / attendanceBase) * 100) : 0,
    };
  }

  function findNextAppointment(appointments, now = new Date()) {
    return sortAppointments(appointments).find((appointment) => {
      return appointment.status !== 'cancelado' && getAppointmentStart(appointment) >= now;
    });
  }

  return {
    SERVICES,
    PROFESSIONALS,
    STATUS_LABELS,
    getService,
    getProfessional,
    getAppointmentStart,
    getAppointmentEnd,
    normalizeAppointment,
    validateAppointment,
    sortAppointments,
    filterAppointments,
    calculateMetrics,
    findNextAppointment,
  };
});
