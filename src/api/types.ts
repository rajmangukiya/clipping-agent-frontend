import type { components } from './schema'

type Schemas = components['schemas']

export type Video = Schemas['VideoOut']
export type VideoPage = Schemas['VideoPage']
export type VideoDeleted = Schemas['VideoDeleted']
export type Transcript = Schemas['TranscriptOut']
export type Clip = Schemas['ClipOut']
export type ClipList = Schemas['ClipList']
export type ClipAspect = Schemas['ClipAspect']
