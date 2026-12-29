<script>
  const { character, database } = $props()

  const name = $derived.by(()=>{
    const data = database?.[character]
    if (!data){ return [character, '#7c8574'] }
    return [data[0], `#${data[1].slice(2)}`]
  })
</script>

<div class="dialogName" style:background-color={name[1]}>
  {name[0]}
</div>

<style>
  .dialogName{
    color: white;
    padding: .2em 1em .2em .5em;
    font-size: .9em;
    min-width: 11em;
    margin-top: .8em;
    position: relative;
    display: inline-block;
  }
  .dialogName::after {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    width: 0;
    height: 0;
    border-top: 1em solid transparent;
    border-bottom: 1em solid transparent;
    border-right: 7px solid #fafafa;
  }
</style>
