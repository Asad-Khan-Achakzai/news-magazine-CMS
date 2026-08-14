import StoryEditor from '@views/stories/StoryEditor'

export const metadata = {
  title: 'Edit Story'
}

const StoryEditorPage = async props => {
  const params = await props.params

  return <StoryEditor storyId={params.id} />
}

export default StoryEditorPage
