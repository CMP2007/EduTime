import {
  configForDate,
  upsertVersion,
  validateSettingsInput,
  validateSettingsVersions,
} from 'domain-settings';
import { AppError, ValidationError } from '../errors.js';
import { todayString } from '../utils/date.js';
import { settingsRepository } from './settings.repository.js';

/** Normaliza la configuración visible: solo los campos del contrato y fijos ordenados. */
function toSettings(version) {
  return {
    goalMinutes: version.goalMinutes,
    quota: version.quota,
    fixedDays: [...version.fixedDays].sort((a, b) => a - b),
  };
}

function invalidConfigError(invalid) {
  const first = invalid[0];
  const scope = first.effectiveDate
    ? `con vigencia ${first.effectiveDate}`
    : 'del archivo';

  return new AppError(
    `La configuración guardada ${scope} no es válida: ${first.errors[0].message} Corrige la configuración desde Inicio.`,
    422,
  );
}

export const settingsService = {
  /** Versiones guardadas, validadas. Falla con 422 si alguna no es válida. */
  async getVersions() {
    const versions = await settingsRepository.findAll();
    const invalid = validateSettingsVersions(versions);
    if (invalid.length > 0) throw invalidConfigError(invalid);
    return versions;
  },

  /** Configuración vigente hoy. */
  async getCurrent() {
    const versions = await this.getVersions();
    return toSettings(configForDate(versions, todayString()));
  },

  /**
   * Guarda una versión con vigencia de hoy.
   *
   * Si las versiones guardadas son válidas, hace upsert sobre ellas. Si alguna
   * incumple las reglas, descarta solo las inválidas, conserva las válidas y
   * añade la versión de hoy: es la vía de recuperación elegida en la spec.
   */
  async save(payload) {
    const errors = validateSettingsInput(payload);
    if (errors.length > 0) {
      throw new ValidationError(errors[0].message);
    }

    const versions = await settingsRepository.findAll();
    const invalid = validateSettingsVersions(versions);

    const version = {
      effectiveDate: todayString(),
      goalMinutes: payload.goalMinutes,
      quota: payload.quota,
      fixedDays: [...payload.fixedDays].sort((a, b) => a - b),
    };

    if (invalid.length === 0) {
      await settingsRepository.upsert(version);
    } else {
      const validVersions = versions.filter(
        (stored) => validateSettingsVersions([stored]).length === 0,
      );
      await settingsRepository.replaceAll(upsertVersion(validVersions, version));
    }

    return toSettings(version);
  },
};
