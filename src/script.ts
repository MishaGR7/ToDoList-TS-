type TodoItem = {
    id: string
    title: string
    isChecked: boolean
}

type TodoState = {
    items: TodoItem[]
    filteredItems: TodoItem[] | null
    searchQuery: string
}

class Todo {
    selectors = {
        root: `[data-js-todo]`,
        newTaskForm: `[data-js-todo-new-task-form]`,
        newTaskInput: `[data-js-todo-new-task-input]`,
        searchTaskForm: `[data-js-todo-search-task-form]`,
        searchTaskInput: `[data-js-todo-search-task-input]`,
        totalTasks: `[data-js-todo-total-tasks]`,
        deleteAllButton: `[data-js-todo-delete-all-button]`,
        list: `[data-js-todo-list]`,
        item: `[data-js-todo-item]`,
        itemCheckbox: `[data-js-todo-item-checkbox]`,
        itemLabel: `[data-js-todo-item-label]`,
        itemDeleteButton: `[data-js-todo-item-delete-button]`,
        emptyMessage: `[data-js-todo-empty-message]`,
    }

    stateClasses = {
        isVisible: `is-visible`,
        isDisappearing: `is-disappearing`,
    }

    localStorageKey = `todo-items`

    rootElement: HTMLElement
    newTaskFormElement: HTMLFormElement
    newTaskInputElement: HTMLInputElement
    searchTaskFormElement: HTMLFormElement
    searchTaskInputElement: HTMLInputElement
    totalTasksElement: HTMLElement
    deleteAllButtonElement: HTMLButtonElement
    listElement: HTMLUListElement
    emptyMessageElement: HTMLElement
    state: TodoState

    constructor() {
        this.rootElement = document.querySelector<HTMLElement>(this.selectors.root)!
        this.newTaskFormElement = this.rootElement.querySelector<HTMLFormElement>(this.selectors.newTaskForm)!
        this.newTaskInputElement = this.rootElement.querySelector<HTMLInputElement>(this.selectors.newTaskInput)!
        this.searchTaskFormElement = this.rootElement.querySelector<HTMLFormElement>(this.selectors.searchTaskForm)!
        this.searchTaskInputElement = this.rootElement.querySelector<HTMLInputElement>(this.selectors.searchTaskInput)!
        this.totalTasksElement = this.rootElement.querySelector<HTMLElement>(this.selectors.totalTasks)!
        this.deleteAllButtonElement = this.rootElement.querySelector<HTMLButtonElement>(this.selectors.deleteAllButton)!
        this.listElement = this.rootElement.querySelector<HTMLUListElement>(this.selectors.list)!
        this.emptyMessageElement = this.rootElement.querySelector<HTMLElement>(this.selectors.emptyMessage)!

        this.state = {
            items: this.getItemsFromLocalStorage(),
            filteredItems: null,
            searchQuery: ``,
        }

        this.render()
        this.bindEvents()
    }

    getItemsFromLocalStorage(): TodoItem[] {
        const rawData = localStorage.getItem(this.localStorageKey)

        if (!rawData) {
            return []
        }

        try {
            const parsedData = JSON.parse(rawData) as TodoItem[]

            return Array.isArray(parsedData) ? parsedData : []
        } catch {
            console.error(`Todo items parse error`)
            return []
        }
    }

    saveItemsToLocalStorage(): void {
        localStorage.setItem(
            this.localStorageKey,
            JSON.stringify(this.state.items),
        )
    }

    render(): void {
        this.totalTasksElement.textContent = this.state.items.length.toString()

        this.deleteAllButtonElement.classList.toggle(
            this.stateClasses.isVisible,
            this.state.items.length > 0,
        )

        const items = this.state.filteredItems ?? this.state.items

        this.listElement.innerHTML = items.map(({ id, title, isChecked }) => `
            <li class="todo__item todo-item" data-js-todo-item>
                <input class="todo-item__checkbox" id="${id}" ${isChecked ? `checked` : ``} type="checkbox" data-js-todo-item-checkbox>
                <label class="todo-item__label" for="${id}" data-js-todo-item-label>${title}</label>
                <button class="todo-item__delete-button" type="button" aria-label="Delete" title="Delete" data-js-todo-item-delete-button>X</button>
            </li>
        `).join(``)

        const isEmptyFilteredItems = this.state.filteredItems?.length === 0
        const isEmptyItems = this.state.items.length === 0

        this.emptyMessageElement.textContent = isEmptyFilteredItems
            ? `Tasks not found`
            : isEmptyItems
                ? `There are no tasks yet`
                : ``
    }

    addItem(title: string): void {
        this.state.items.push({
            id: crypto.randomUUID?.() ?? Date.now().toString(),
            title,
            isChecked: false,
        })

        this.saveItemsToLocalStorage()
        this.render()
    }

    deleteItem(id: string): void {
        this.state.items = this.state.items.filter((item) => item.id !== id)
        this.saveItemsToLocalStorage()
        this.render()
    }

    toggleCheckedState(id: string): void {
        this.state.items = this.state.items.map((item) => {
            if (item.id === id) {
                return {
                    ...item,
                    isChecked: !item.isChecked,
                }
            }

            return item
        })

        this.saveItemsToLocalStorage()
        this.render()
    }

    filter(): void {
        const queryFormatted = this.state.searchQuery.toLowerCase()

        this.state.filteredItems = this.state.items.filter(({ title }) => {
            const titleFormatted = title.toLowerCase()

            return titleFormatted.includes(queryFormatted)
        })

        this.render()
    }

    resetFilter(): void {
        this.state.filteredItems = null
        this.state.searchQuery = ``
        this.searchTaskInputElement.value = ``
        this.render()
    }

    onNewTaskFormSubmit = (event: SubmitEvent): void => {
        event.preventDefault()

        const newTodoItemTitle = this.newTaskInputElement.value.trim()

        if (newTodoItemTitle.length > 0) {
            this.addItem(newTodoItemTitle)
            this.resetFilter()
            this.newTaskInputElement.value = ``
            this.newTaskInputElement.focus()
        }
    }

    onSearchTaskFormSubmit = (event: SubmitEvent): void => {
        event.preventDefault()
    }

    onSearchTaskInputChange = (event: Event): void => {
        const target = event.target as HTMLInputElement
        const value = target.value.trim()

        if (value.length > 0) {
            this.state.searchQuery = value
            this.filter()
        } else {
            this.resetFilter()
        }
    }

    onDeleteAllButtonClick = (): void => {
        const isConfirmed = confirm(`Are you sure you want to delete all?`)

        if (isConfirmed) {
            this.state.items = []
            this.saveItemsToLocalStorage()
            this.render()
        }
    }

    onClick = (event: MouseEvent): void => {
        const target = event.target as HTMLElement

        if (target.matches(this.selectors.itemDeleteButton)) {
            const itemElement = target.closest<HTMLElement>(this.selectors.item)!
            const itemCheckboxElement = itemElement.querySelector<HTMLInputElement>(this.selectors.itemCheckbox)!

            itemElement.classList.add(this.stateClasses.isDisappearing)

            setTimeout(() => {
                this.deleteItem(itemCheckboxElement.id)
            }, 400)
        }
    }

    onChange = (event: Event): void => {
        const target = event.target as HTMLInputElement

        if (target.matches(this.selectors.itemCheckbox)) {
            this.toggleCheckedState(target.id)
        }
    }

    bindEvents(): void {
        this.newTaskFormElement.addEventListener(`submit`, this.onNewTaskFormSubmit)
        this.searchTaskFormElement.addEventListener(`submit`, this.onSearchTaskFormSubmit)
        this.searchTaskFormElement.addEventListener(`input`, this.onSearchTaskInputChange)
        this.deleteAllButtonElement.addEventListener(`click`, this.onDeleteAllButtonClick)
        this.listElement.addEventListener(`click`, this.onClick)
        this.listElement.addEventListener(`change`, this.onChange)
    }
}

new Todo()
