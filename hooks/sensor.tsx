import type { ClientModule } from 'claude-code'

// Invisível: só conta ao painel se a pessoa pediu menos movimento no computador ou no aplicativo.
const Sensor: ClientModule<null, { reduzido: boolean }> = (_, surface) => {
  const { Box } = surface.elements
  const reduzido = surface.isMotionReduced
  if (surface.state?.reduzido !== reduzido) {
    surface.post({ reduzido })
    surface.setState({ reduzido })
  }
  return <Box />
}
export default Sensor
