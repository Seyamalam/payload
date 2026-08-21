import { mutationGeneric, queryGeneric } from 'convex/server'

export const ping = queryGeneric({
  handler: () => 'pong',
})

export const generateUploadUrl = mutationGeneric({
  handler: async () => {
    throw new Error('generateUploadUrl is not implemented yet')
  },
})

export const recordUpload = mutationGeneric({
  handler: async () => {
    throw new Error('recordUpload is not implemented yet')
  },
})

export const deleteByKey = mutationGeneric({
  handler: async () => {
    throw new Error('deleteByKey is not implemented yet')
  },
})

export const getUrlByKey = queryGeneric({
  handler: async () => null,
})
