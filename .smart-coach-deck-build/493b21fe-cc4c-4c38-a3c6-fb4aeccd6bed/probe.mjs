import { Presentation, PresentationFile } from '@oai/artifact-tool';

const deck = Presentation.create({ slideSize: { width: 1280, height: 720 } });
deck.slides.add().background.fill = '#08111F';
const file = await PresentationFile.exportPptx(deck);
await file.save('.smart-coach-deck-build/493b21fe-cc4c-4c38-a3c6-fb4aeccd6bed/probe.pptx');
console.log('exported');
