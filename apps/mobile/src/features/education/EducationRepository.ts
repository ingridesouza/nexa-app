import { educationContent, type EducationTopic } from './content/educationContent';

export type EducationTrack = {
  id: 'apertado' | 'organizar' | 'futuro';
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  accent: 'primary' | 'income' | 'expense' | 'blue' | 'indigo';
};

const tracks: EducationTrack[] = [
  {
    id: 'apertado',
    title: 'Estou apertado',
    subtitle: 'Alívio rápido para momentos difíceis.',
    description: 'Passos simples para organizar o mês e respirar melhor.',
    icon: 'warning',
    accent: 'expense',
  },
  {
    id: 'organizar',
    title: 'Quero me organizar',
    subtitle: 'Clareza sem planilhas difíceis.',
    description: 'Organize seus números com leveza e sem culpa.',
    icon: 'playlist-add-check',
    accent: 'primary',
  },
  {
    id: 'futuro',
    title: 'Quero pensar no futuro',
    subtitle: 'Comece pequeno e siga com calma.',
    description: 'Metas simples para ganhar segurança.',
    icon: 'auto-graph',
    accent: 'indigo',
  },
];

const useRemoteEducation = false;

export const EducationRepository = {
  async getTracks(): Promise<EducationTrack[]> {
    if (useRemoteEducation) {
      throw new Error('Remote education not enabled');
    }
    return tracks;
  },
  async getTopics(track: EducationTrack['id']): Promise<EducationTopic[]> {
    if (useRemoteEducation) {
      throw new Error('Remote education not enabled');
    }
    return educationContent.filter((topic) => topic.track === track);
  },
  async getTopicById(id: string): Promise<EducationTopic | null> {
    if (useRemoteEducation) {
      throw new Error('Remote education not enabled');
    }
    return educationContent.find((topic) => topic.id === id) ?? null;
  },
};
