import DefaultTheme from 'vitepress/theme'
import CurriculumTable from './components/CurriculumTable.vue'
import LearningPath from './components/LearningPath.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('CurriculumTable', CurriculumTable)
    app.component('LearningPath', LearningPath)
  }
}
