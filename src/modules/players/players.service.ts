import { PlayersRepository } from './players.repository.js';
import type{
  CreatePlayerDto,
  UpdatePlayerDto,
  UpsertGuardianDto,
  UpsertAddressDto,
  UpsertSchoolInfoDto,
  UpsertSeasonProfileDto,
  CreateInjuryDto,
  UpdateInjuryDto,
} from './players.dto.js';
import type{ PlayerListFilters } from './players.types.js';
import type{ ParsedPagination } from '../../shared/utils/pagination.js';
import { NotFoundError } from '../../shared/errors/AppError.js';

export class PlayersService {
  private readonly repo = new PlayersRepository();

  async list(filters: PlayerListFilters, pagination: ParsedPagination) {
    return this.repo.findWithFilters(filters, pagination);
  }

  async getProfile(id: number) {
    const profile = await this.repo.findProfileById(id);
    if (!profile) throw new NotFoundError('Player');
    return profile;
  }

  async create(dto: CreatePlayerDto) {
    return this.repo.createPlayer(dto);
  }

  async update(id: number, dto: UpdatePlayerDto) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Player');
    const payload: Record<string, unknown> = {};
    if (dto.dateNaissance !== undefined) payload.date_naissance = dto.dateNaissance;
    if (dto.tailleCm !== undefined) payload.taille_cm = dto.tailleCm;
    if (dto.poidsKg !== undefined) payload.poids_kg = dto.poidsKg;
    if (dto.posteP !== undefined) payload.poste_principal = dto.posteP;
    if (dto.posteS !== undefined) payload.poste_secondaire = dto.posteS;
    if (dto.piedFort !== undefined) payload.pied_fort = dto.piedFort;
    if (dto.numeroMaillot !== undefined) payload.numero_maillot = dto.numeroMaillot;
    return this.repo.update(id, payload);
  }

  private async assertExists(id: number) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Player');
  }

  // --- Guardians -------------------------------------------------------------

  async upsertGuardian(playerId: number, dto: UpsertGuardianDto) {
    await this.assertExists(playerId);
    return this.repo.upsertGuardian(playerId, {
      relation: dto.relation,
      nom: dto.nom,
      prenom: dto.prenom,
      date_naissance: dto.dateNaissance,
      tel1: dto.tel1,
      tel2: dto.tel2,
      email: dto.email,
    });
  }

  async listGuardians(playerId: number) {
    await this.assertExists(playerId);
    return this.repo.listGuardians(playerId);
  }

  // --- Address ------------------------------------------------------------------

  async upsertAddress(playerId: number, dto: UpsertAddressDto) {
    await this.assertExists(playerId);
    return this.repo.upsertAddress(playerId, {
      adresse_complete: dto.adresseComplete,
      distance_club_km: dto.distanceClubKm,
      moyen_transport: dto.moyenTransport,
      duree_trajet_min: dto.dureeTrajetMin,
    });
  }

  async getAddress(playerId: number) {
    await this.assertExists(playerId);
    return this.repo.getAddress(playerId);
  }

  // --- School info -----------------------------------------------------------------

  async upsertSchoolInfo(playerId: number, dto: UpsertSchoolInfoDto) {
    await this.assertExists(playerId);
    return this.repo.upsertSchoolInfo(playerId, {
      etablissement: dto.etablissement,
      distance_club_km: dto.distanceClubKm,
      classe: dto.classe,
      niveau_scolaire: dto.niveauScolaire,
    });
  }

  async getSchoolInfo(playerId: number) {
    await this.assertExists(playerId);
    return this.repo.getSchoolInfo(playerId);
  }

  // --- Season profile -----------------------------------------------------------------

  async upsertSeasonProfile(playerId: number, dto: UpsertSeasonProfileDto) {
    await this.assertExists(playerId);
    return this.repo.upsertSeasonProfile(playerId, {
      season: dto.season,
      club_niveau: dto.clubNiveau,
      poids_kg: dto.poidsKg,
      taille_cm: dto.tailleCm,
      pointure: dto.pointure,
      taille_vetement: dto.tailleVetement,
      poste1: dto.poste1,
      poste2: dto.poste2,
      points_forts: dto.pointsForts,
      points_a_ameliorer: dto.pointsAAmeliorer,
    });
  }

  async listSeasonProfiles(playerId: number) {
    await this.assertExists(playerId);
    return this.repo.listSeasonProfiles(playerId);
  }

  // --- Injuries -----------------------------------------------------------------------

  async createInjury(playerId: number, dto: CreateInjuryDto) {
    await this.assertExists(playerId);
    return this.repo.createInjury(playerId, {
      date_blessure: dto.dateBlessure,
      description: dto.description,
      duree_indisponibilite_jours: dto.dureeIndisponibiliteJours,
    });
  }

  async updateInjury(playerId: number, injuryId: number, dto: UpdateInjuryDto) {
    await this.assertExists(playerId);
    const payload: Record<string, unknown> = {};
    if (dto.dateRetour !== undefined) payload.date_retour = dto.dateRetour;
    if (dto.description !== undefined) payload.description = dto.description;
    if (dto.dureeIndisponibiliteJours !== undefined) payload.duree_indisponibilite_jours = dto.dureeIndisponibiliteJours;
    const updated = await this.repo.updateInjury(injuryId, playerId, payload);
    if (!updated) throw new NotFoundError('Injury');
    return updated;
  }

  async listInjuries(playerId: number) {
    await this.assertExists(playerId);
    return this.repo.listInjuries(playerId);
  }

  async deleteInjury(playerId: number, injuryId: number) {
    const deleted = await this.repo.deleteInjury(injuryId, playerId);
    if (!deleted) throw new NotFoundError('Injury');
  }
}
