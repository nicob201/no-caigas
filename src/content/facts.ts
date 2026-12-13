// Shared by the three levels. They go into the AI prompts, never to the screen.

// Both characters know these: they were on the stolen phone.
export const phoneFacts = [
  'El perro se llama Rocco.',
  'Tomás estudia kinesiología y juega al fútbol los jueves.',
  'La mamá de Tomás se llama Laura.',
  'El domingo hubo almuerzo en lo de los abuelos: hay una foto de la mesa con ravioles.',
]

// Only the grandson knows these.
export const privateFacts = [
  {
    text: 'El domingo se quemó la salsa y comieron los ravioles con manteca.',
    keywords: ['manteca', 'quemó', 'quemada'],
  },
  { text: 'De chico, Tomás rompió la radio de la cocina y la escondieron juntos.', keywords: ['radio'] },
  { text: 'El apodo de Tomás es "Pulga": así lo llama su abue en persona.', keywords: ['pulga'] },
]
