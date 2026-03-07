import type { Sentence } from "../domain/sentence.js";

export interface SearchSentencesParameter {
  readonly query: string;
  readonly language?: string;
  readonly targetLang?: string;
  readonly limit: number;
  readonly offset: number;
  readonly random: boolean;
}

export interface SentenceWithTranslation {
  readonly sourceSentence: Sentence;
  readonly translationSentence: Sentence;
}

export interface SentenceRepository {
  findBySentenceNumber(sentenceNumber: number): Sentence | undefined;
  searchSentences(param: SearchSentencesParameter): Sentence[];
  searchSentencesWithTranslations(
    param: SearchSentencesParameter,
  ): SentenceWithTranslation[];
  findTranslations(sentenceNumber: number): SentenceWithTranslation[];
}
